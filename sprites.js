"use strict";

function makeKartSprites(drivers) {
  const ink = "#211b21", white = "#fff9e7", shadow = "#55434c";

  function makeSprite(driver, index, rear) {
    const canvas = document.createElement("canvas");
    canvas.width = 42;
    canvas.height = 40;
    const g = canvas.getContext("2d");
    const box = (x,y,w,h,color) => {
      g.fillStyle = color;
      g.fillRect(x,y,w,h);
    };
    // Rasterize ellipses one row at a time for crisp, stepped outlines.
    function oval(cx,cy,rx,ry,color) {
      for (let dy=-ry+1; dy<ry; dy++) {
        const span = Math.round(rx*Math.sqrt(1-(dy/ry)**2)-.5);
        box(cx-span,cy+dy,span*2+1,1,color);
      }
    }
    function outlined(cx,cy,rx,ry,color) {
      oval(cx,cy,rx,ry,ink);
      oval(cx,cy,rx-1,ry-1,color);
    }
    function eye(x,y) {
      oval(x,y,3,3,white);
      box(x,y-1,2,4,ink);
      box(x,y-1,1,1,"#fff");
    }
    function smile(cx,y) {
      oval(cx,y,4,3,ink);
      box(cx-2,y+1,4,1,"#ff7793");
      box(cx-1,y+2,2,1,"#df4562");
    }

    oval(21,37,18,3,"#15171d55");
    box(4,29,8,8,ink); box(30,29,8,8,ink);
    box(5,32,3,4,"#625260"); box(34,32,3,4,"#625260");
    outlined(21,29,17,7,"#372a3a");
    box(10,23,22,8,ink);
    box(12,24,18,7,shadow);

    if (index === 0) {
      const yellow = "#ffdb40", gold = "#e79720", red = "#ec3e32";
      outlined(21,25,11,8,red);
      if (rear) {
        outlined(21,25,10,8,"#35834c");
        oval(21,24,7,5,"#6cb44f");
        box(20,20,2,11,"#215b38");
        box(15,24,12,2,"#215b38");
        box(17,22,2,2,"#97cc5a");
        box(23,27,3,1,"#97cc5a");
      } else {
        box(14,21,3,7,"#b32229"); box(25,21,3,7,"#b32229");
        box(15,23,2,2,yellow); box(25,23,2,2,yellow);
        box(18,25,7,2,white); box(20,27,2,4,white);
      }
      outlined(21,15,10,9,yellow);
      box(15,21,12,1,gold);
      if (!rear) {
        eye(17,14); eye(25,14);
        box(13,18,4,2,"#ff8a92"); box(27,18,3,2,"#ff8a92");
        smile(22,19);
      }
      outlined(21,7,10,6,white);
      box(15,9,13,2,"#eadfbd");
      box(13,10,17,2,ink);
      box(14,9,16,2,red);
      if (rear) {
        box(18,8,6,2,"#ac2930");
        box(19,8,4,1,"#ffa39e");
      } else {
        box(19,5,6,1,red); box(21,6,2,3,red);
        box(27,10,6,2,ink); box(27,9,5,2,red);
      }
    } else if (index === 1) {
      const cream = "#fff3df", shade = "#ddbdab", pink = "#ee7b9a";
      outlined(21,24,9,8,cream);
      outlined(15,9,4,9,cream);
      outlined(26,8,4,8,cream);
      if (rear) {
        box(14,6,2,8,shade); box(25,5,2,8,shade);
      } else {
        oval(15,9,2,6,pink); oval(26,8,2,5,pink);
        box(14,5,1,5,"#ffb4bf"); box(25,4,1,5,"#ffb4bf");
      }
      outlined(21,18,10,8,cream);
      box(15,23,12,2,shade);
      if (rear) {
        box(18,16,6,1,"#fffdf0");
        box(19,20,4,2,shade);
        outlined(21,27,5,3,white);
      } else {
        box(15,16,4,2,ink); box(16,15,2,1,ink);
        box(24,16,4,2,ink); box(25,15,2,1,ink);
        box(13,19,4,2,pink); box(26,19,3,2,pink);
        box(20,18,3,1,"#be4a6d");
        smile(21,21);
        box(20,20,2,1,white);
      }
    } else if (index === 2) {
      const fur = "#b87038", light = "#d99350", beige = "#f7cd8a";
      outlined(21,25,11,8,fur);
      outlined(13,9,5,5,fur); outlined(30,9,5,5,fur);
      oval(13,9,2,2,rear ? "#8a4e31" : beige);
      oval(30,9,2,2,rear ? "#8a4e31" : beige);
      outlined(21,16,12,10,fur);
      oval(20,14,9,6,light);
      box(14,8,8,1,"#ebab6b");
      if (rear) {
        box(16,19,2,2,"#8a4e31"); box(21,21,2,2,"#8a4e31"); box(25,18,2,2,"#8a4e31");
      } else {
        oval(21,20,7,5,beige);
        box(14,15,4,2,ink); box(15,14,2,1,ink);
        box(25,15,4,2,ink); box(26,14,2,1,ink);
        oval(21,17,3,2,ink);
        smile(21,21);
      }
    } else if (index === 3) {
      const brown = "#985637", tan = "#d28b4b", face = "#ffe6a8";
      outlined(12,21,6,8,brown); outlined(30,21,6,8,brown);
      outlined(21,20,11,12,tan);
      box(12,6,4,8,ink); box(26,6,4,8,ink);
      box(13,8,3,5,brown); box(26,8,3,5,brown);
      if (rear) {
        oval(21,15,9,7,brown);
        box(15,15,3,2,tan); box(23,15,3,2,tan);
        box(18,20,5,2,"#6c3b30"); box(21,23,4,2,"#6c3b30");
      } else {
        oval(17,16,6,7,face); oval(25,16,6,7,face);
        eye(17,15); eye(24,15);
        box(19,17,4,3,"#e18c23"); box(20,20,2,2,"#9f502b");
        oval(21,25,6,4,face);
        box(17,24,2,2,tan); box(21,26,2,2,tan); box(25,24,1,2,tan);
      }
    } else {
      const navy = "#30354e", blue = "#525475", red = "#bc3446", gold = "#ffce4e";
      outlined(21,24,14,8,"#651f39");
      oval(21,24,12,6,red);
      box(12,24,3,4,"#de5460"); box(28,24,3,4,"#de5460");
      outlined(21,16,11,10,navy);
      oval(21,14,9,6,blue);
      if (rear) {
        box(17,17,2,2,navy); box(21,19,2,3,navy); box(25,17,2,2,navy);
        box(19,24,5,2,gold);
      } else {
        box(14,13,5,2,ink); box(23,13,5,2,ink);
        box(16,15,3,3,"#ff5b51"); box(24,15,3,3,"#ff5b51");
        box(17,15,1,1,white); box(25,15,1,1,white);
        outlined(22,20,6,4,gold);
        box(18,21,8,1,"#d89526");
        box(20,25,3,3,gold);
      }
      box(11,4,4,6,ink); box(19,1,4,7,ink); box(27,4,4,6,ink);
      box(12,6,18,6,ink);
      box(12,5,2,4,gold); box(20,2,2,6,gold); box(28,5,2,4,gold);
      box(13,8,16,3,gold); box(15,10,12,1,"#d18721");
      box(20,7,2,3,rear ? "#fff1a3" : "#ea3d58");
    }

    // Chassis and bumper are layered in front of the seated driver.
    outlined(21,31,16,6,driver.paint);
    box(10,31,22,2,rear ? "#3b2c3b" : "#ffe6b0");
    box(8,31,5,2,rear ? "#ff7054" : "#fff9ba");
    box(29,31,5,2,rear ? "#ff7054" : "#fff9ba");
    box(14,34,14,2,ink);
    box(16,34,10,1,"#9c8691");
    return canvas;
  }

  return drivers.map((driver,index) => ({
    front:makeSprite(driver,index,false),
    rear:makeSprite(driver,index,true)
  }));
}
