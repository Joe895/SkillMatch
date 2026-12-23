import {test} from 'node:test';
import assert from 'node:assert/strict';
import {screen} from '../screen.mjs';
test('Local screening blocks contact hints and holds unfamiliar content',()=>{
 for(const text of ['w h a t s a p p','example@domain.org','+254 712 345 678','zero seven one two three four','Telegram','name at domain dot com','Contact me privately','０７１２３４５６７８'])assert.equal(screen(text),'block',text);
 for(const text of ['Thank you','Please preserve the original meaning.','I will upload the revised draft soon.'])assert.equal(screen(text),'pass',text);
 assert.equal(screen('Clarify the notation for the appendix.'),'review');
});
