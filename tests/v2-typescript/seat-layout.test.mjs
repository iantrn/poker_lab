import test from "node:test";
import assert from "node:assert/strict";
import { seatPoint } from "../../frontend/src/components/seat-layout.ts";
for (let count=2;count<=9;count++) {
  for (const portrait of [false,true]) test(`${count} seats ${portrait?"portrait":"landscape"}`,()=>{
    const points=Array.from({length:count},(_,i)=>seatPoint(i,count,portrait));
    assert.deepEqual(points[0],[50,portrait?91:92]);
    assert.equal(new Set(points.map(p=>p.join(","))).size,count);
    for(const [x,y] of points) assert.ok(x>=0&&x<=100&&y>=0&&y<=100);
    for(const [x,y] of points) assert.ok(points.some(p=>p[0]===100-x&&p[1]===y),"symmetric layout");
  });
}
test("out of range seats rejected",()=>{assert.throws(()=>seatPoint(0,10));assert.throws(()=>seatPoint(2,2));});

test("six-max exactly follows normalized screenshot anchors",()=>{assert.deepEqual(Array.from({length:6},(_,i)=>seatPoint(i,6)),[[50,92],[12,68],[15,29],[50,17],[85,29],[88,68]]);});
