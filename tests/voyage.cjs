const layout=require('../deck-layout.js'),assert=require('node:assert/strict');
let n=0;
for(const [w,h] of [[320,568],[375,812],[390,844],[428,926],[768,1024],[640,360],[844,390],[1024,600],[1280,720],[1366,768],[1440,900],[1920,1080],[2048,954],[2560,1080],[3840,2160]]){
 const l=layout(w,h),{header,pad,body,gap,main,rows,columns,cardHeight,cardWidth,tools,foot,font}=l;
 assert.equal(header+gap+body+2*pad,h);
 assert(cardHeight*rows+gap*(rows+1)+tools+foot<=body);
 assert(cardWidth*columns+gap*(columns-1)<=main);
 assert(cardHeight-2.42*font>78&&cardWidth>=128,'art area '+w);
 assert(l.count<=6);n++;
 if(w===2048)console.log('2048 x 954',l)
}
console.log('Layout bounds passed',n);
