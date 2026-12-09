import * as C from '../lib/cannon-es.js'
const w = new C.World({ gravity: new C.Vec3(0, -9.8, 0) })
const mA = new C.Material('a'), mB = new C.Material('b')
w.addContactMaterial(new C.ContactMaterial(mA, mB, { friction: 1, restitution: 0.02, contactEquationStiffness: 3e6, contactEquationRelaxation: 4 }))
const head = new C.Body({ mass: 0, type: C.Body.KINEMATIC, material: mA, collisionFilterGroup: 1, collisionFilterMask: 2 })
head.addShape(new C.Sphere(0.21)); w.addBody(head)
const f = new C.Body({ mass: 0.5, material: mB, collisionFilterGroup: 2, collisionFilterMask: 1 })
for (let i = 0; i < 6; i++) f.addShape(new C.Sphere(0.04), new C.Vec3(i * 0.045, 0, 0))
f.position.set(-0.1, 0.5, 0); w.addBody(f)
for (let i = 0; i < 240; i++) { w.step(1 / 120) }
const dd = new C.Vec3(); let worst = 0
f.shapes.forEach((s, i) => { const wp = f.pointToWorldFrame(f.shapeOffsets[i]); worst = Math.max(worst, 0.25 - wp.distanceTo(head.position)) })
console.log('pos', f.position.toArray().map(v => v.toFixed(3)), 'worstPen', worst.toFixed(4), 'contacts', w.contacts.length)
