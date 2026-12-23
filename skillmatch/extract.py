"""Bounded, text-only Open XML inspection. Never run macros or embedded files."""
import sys, zipfile, re, xml.etree.ElementTree as ET
with zipfile.ZipFile(sys.argv[1]) as z:
    budget = 6000000
    names = [n for n in z.namelist() if re.fullmatch(r'word/(document|header\d+|footer\d+|footnotes|endnotes|comments)\.xml|ppt/notesSlides/notesSlide\d+\.xml|ppt/slides/slide\d+.xml|xl/(sharedStrings|worksheets/sheet\d+).xml', n)]
    strings=[]
    for name in sorted(names,key=lambda n:int(''.join(filter(str.isdigit,n)) or 0)):
        budget -= z.getinfo(name).file_size
        if budget < 0: raise ValueError('Too large for local extraction')
        data=z.read(name)
        if b'<!DOCTYPE' in data or b'<!ENTITY' in data or b'\x00' in data: raise ValueError('Unsafe XML')
        root=ET.fromstring(data)
        for p in root.iter():
            tag=p.tag.split('}')[-1]
            if tag in ('p','si'):
                text=''.join(x.text or '' for x in p.findall('.//{*}t'))
                if tag=='si': strings.append(text)
                else: print(text)
            if tag=='c':
                val=p.findtext('{*}v') or p.findtext('.//{*}t') or ''
                print(p.get('r'),strings[int(val)] if p.get('t')=='s' else val,p.findtext('{*}f') or '')
