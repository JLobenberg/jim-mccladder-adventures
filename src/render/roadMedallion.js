// Last Stand (36de73a), locking disk and two opposed wind currents.
// Work on a private texture so other portals keep the original diamond.
export function roadMedallion(image,active){
  const canvas=document.createElement("canvas");
  canvas.width=image.width;canvas.height=image.height;
  const c=canvas.getContext("2d");
  c.drawImage(image,0,0);
  c.translate(56.5,64.5);
  c.scale(.36,.36);
  c.beginPath();c.arc(0,0,30,0,2*Math.PI);
  c.fillStyle=active?"#153e50":"#727272";c.fill();
  c.strokeStyle=active?"#ffdb89":"#909090";c.lineWidth=3;c.stroke();
  c.strokeStyle=active?"#c1fff6":"#3c3c3c";
  for(let i=0;i<2;i++){
    c.rotate(Math.PI);
    c.beginPath();
    for(const p of [[-22,-4],[-9,-10],[11,-4],[18,-11],[10,-18],[4,-14]])c.lineTo(...p);
    c.stroke();
  }
  return canvas;
}
