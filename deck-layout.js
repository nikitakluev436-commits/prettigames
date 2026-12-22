// Allocate space before images load. A page never borrows height from the next row.
function deckLayout(width,height){
 const phone=width<640||height>width*1.14;
 const low=height<510&&!phone;
 const clamp=(v,a,b)=>Math.round(Math.min(b,Math.max(a,v)));
 const gap=clamp(Math.min(width,height)*.016,6,24),pad=gap*1.5;
 const header=phone?108:clamp(height*.102,low?45:64,126);
 const tools=clamp(height*.074,low?39:50,94);
 const foot=clamp(height*.063,low?34:44,82);
 const body=height-2*pad-header-gap;
 const shelf=body-tools-foot-2*gap;
 const main=phone?width-2*pad:Math.round((width-2*pad-gap)*.61);
 const columns=phone?(width<500?2:3):main>480?3:2;
 const rows=shelf>=290?2:1;
 const cardWidth=Math.floor((main-(columns-1)*gap)/columns);
 const cardHeight=Math.floor((shelf-(rows-1)*gap)/rows);
 const font=clamp(Math.min(cardWidth*.098,cardHeight*.088),low?12:14, 30);
 return {width,height,phone,low,header,gap,pad,tools,foot,main,body,columns,rows,cardWidth,cardHeight,font,count:rows*columns}
}
if(typeof module!=='undefined')module.exports=deckLayout;
