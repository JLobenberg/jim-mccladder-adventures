// Native 24x32 pixel cels in the same five-column/four-row player sheet format.
// Small stature is built into the cels, preserving the usual world registration.
export function folkloreSheets(){
 const colors={ink:"#27202a",green:"#2d6447",fern:"#50945c",bright:"#89b765",gold:"#f2ca68",ochre:"#b57938",skin:"#e4b080",hair:"#ae5939",white:"#f0eee0",boot:"#3a3034",wing:"#a3dedc",wingLight:"#d9f3e9",lavender:"#9271ad",violet:"#5c4b80"};
 const result={};
 for(const kind of ["leprechaun","fairy","folklore_gold"]){
  const cv=document.createElement("canvas");cv.width=120;cv.height=128;const c=cv.getContext("2d");
  for(let row=0;row<4;row++)for(let col=0;col<5;col++){
   const ox=24*col,oy=32*row,b=(x,y,w,h,p)=>{c.fillStyle=colors[p]||p;c.fillRect(ox+x,oy+y,w,h);};
   const side=row>1,back=row===1,flip=row===2;
   if(kind==="leprechaun"){
    const lift=col===2||col===4?1:0,y=lift;
    b(5,13+y,14,2,"ink");b(6,7+y,12,7,"ink");b(7,8+y,10,5,"green");b(7,8+y,9,1,"fern");b(7,11+y,10,2,"boot");b(10,11+y,3,2,"gold");
    b(6,15+y,12,6,"ink");b(7,15+y,10,5,back?"hair":"skin");b(7,18+y,10,3,"hair");b(side?(flip?7:14):8,16+y,2,1,back?"hair":"ink");if(!side&&!back)b(14,16+y,1,1,"ink");
    b(5,21+y,14,6,"ink");b(6,21+y,12,5,"green");b(7,21+y,4,4,"fern");b(5,23+y,2,2,"skin");b(17,23+y,2,2,"skin");
    b(9,22+y,1,4,"gold");b(7,26+y,10,2,"boot");b(11,26+y,3,1,"gold");
    const a=col%2===0?1:0;
    b(7,28,4,3+(col?a:0),"boot");b(13,28,4,3+(col?1-a:0),"boot");b(6,31,5,1,"ink");b(13,31,5,1,"ink");
   }else if(kind==="fairy"){
    const flutter=col%2,wy=flutter?0:2;
    b(4,11+wy,5,9-wy,"violet");b(15,11+wy,5,9-wy,"violet");b(5,12+wy,4,6-wy,"wing");b(15,12+wy,4,6-wy,"wing");b(6,12+wy,2,4-wy,"wingLight");b(16,12+wy,2,4-wy,"wingLight");
    b(9,12,6,6,"ink");b(10,12,4,4,"gold");b(10,15,4,3,back?"ochre":"skin");if(!back)b(flip?10:13,16,1,1,"ink");
    b(10,18,4,3,"lavender");b(9,20,6,3,"violet");b(10,20,4,2,"lavender");b(8,21,2,1,"skin");b(14,21,2,1,"skin");b(10,24,1,2,"skin");b(13,24,1,2,"skin");
    b(3,9,1,1,"wingLight");b(20,19,1,1,"wingLight");
   }else{
    b(5,21,14,2,"boot");b(4,23,16,7,"ink");b(5,25,14,5,"boot");b(7,30,10,2,"ink");
    b(6,22,12,2,"ochre");b(7,19,4,3,"gold");b(12,18,4,4,"gold");b(8,19,2,1,"white");b(13,18,2,1,"white");b(5,23,14,1,"gold");b(7,25,2,4,"ochre");
   }
  }
  result[kind]=cv.toDataURL("image/png");
 }
 return result;
}
