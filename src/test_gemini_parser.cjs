const {test}=require('node:test'), assert=require('node:assert/strict');
const {parseSection}=require('./gemini-extension/quota-parser.js');
const now=new Date(2026,11,11,15,5);
test('official Chinese Gemini quota text and resets',()=>{
  const s=parseSection('当前用量\n已使用 3%\n重置时间：18:18',now);
  assert.equal(s.percentUsed,3);assert.equal(s.resetsAt,new Date(2026,11,11,18,18).getTime());
  const w=parseSection('每周限额\n重置时间：12月15日17:18\n已使用 1%',now);
  assert.equal(w.percentUsed,1);assert.equal(w.resetsAt,new Date(2026,11,15,17,18).getTime());
});
test('zero, exhausted, English, missing and unknown resets',()=>{
 assert.equal(parseSection('0% used').percentUsed,0);
 assert.equal(parseSection('Used 100%').percentUsed,100);
 assert.equal(parseSection('loading'),null);assert.equal(parseSection('已使用 101%'),null);
 assert.equal(parseSection('3% used\nResets on an unknown date').resetsAt,null);
});

test('English 12-hour reset clocks keep AM/PM',()=>{
 assert.equal(parseSection('3% used\nResets at 6:18 PM',now).resetsAt,new Date(2026,11,11,18,18).getTime());
 assert.equal(parseSection('3% used\nResets at 12:18 AM',now).resetsAt,new Date(2026,11,12,0,18).getTime());
});
