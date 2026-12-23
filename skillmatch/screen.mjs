// Small local multinomial Naive Bayes model. Synthetic pilot examples only.
// Unknown language stays in the staff queue. No external requests.
const examples=[
 'please preserve the original meaning thank you for the update yes that looks good thanks received okay ok hello hi thank you please check the references citations apa format deadline can you review section two the introduction conclusion and title page of the document please use uk english spelling the instructions are clear i will upload the revised draft soon i have attached the file please review the changes i can do this today tomorrow before the deadline please clarify the requirements for this order thanks for your help please send the final version here thank you',
 'contact me privately reach me directly send me your email number mobile phone details text me call me connect outside here whatsapp telegram instagram my handle username is email me at gmail dot com lets chat elsewhere find me on social media dm me add me private payment pay directly mpesa send money my number is share contacts follow my profile message me outside the platform'
];
const tokens=s=>s.toLowerCase().match(/\p{L}+/gu)||[];
const models=examples.map(s=>{
 const words=tokens(s),counts=new Map();
 for(const word of words)counts.set(word,(counts.get(word)||0)+1);
 return {counts,total:words.length};
});
const vocab=new Set(models.flatMap(m=>[...m.counts.keys()])).size;
export function screen(text){
 const s=text.normalize('NFKC').toLowerCase().replace(/\p{Cf}/gu,'');
 const digits=s.replace(/[^\p{Nd}]/gu,'');
 const compact=s.replace(/[^a-z0-9]/g,'');
 if(digits.length>=7||/@|https?:|www\.|\b[a-z0-9_-]+\s*\.\s*(?:com|org|net|ke|io|me|co|edu|uk)\b|\bat\b.*\bdot\b|\b(?:dm|ig|phone|email|my handle|username|contacts?|snapchat|discord|signal|facebook|linkedin|tiktok|mpesa)\b|(?:zero|one|two|three|four|five|six|seven|eight|nine)(?:[\s,-]+(?:zero|one|two|three|four|five|six|seven|eight|nine)){3}/i.test(s)||/whatsapp|telegram|instagram|gmail|callme|textme|reachme|phonenumber|sendmoney|contactme/.test(compact))return 'block';
 const words=tokens(s);
 const [safe,risk]=models.map(m=>words.reduce((sum,k)=>sum+Math.log(((m.counts.get(k)||0)+1)/(vocab+m.total)),0));
 if(risk-safe>2&&words.some(w=>['private','privately','outside','reach','call','connect','add','follow','directly','elsewhere','social','send'].includes(w)))return 'block';
 if(!words.length||words.some(k=>!models[0].counts.has(k))||/[^\p{L}\s.,!?'-]/u.test(s)||/\p{Cf}/u.test(text))return 'review';
 return safe-risk>1?'pass':'review';
}
