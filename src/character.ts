import {
  CapsuleGeometry, Group, MathUtils, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry,
  type BufferGeometry, type Vector3,
} from "three";

interface Character{
  root:Group;
  pose(position:Vector3, heading:number, walking:boolean, crossing:boolean, delta:number, time:number, climbing:boolean, climbPhase:number):void;
}

export function createCharacter():Character{
  const root = new Group();
  root.name = "player";
  const figure = new Group();
  root.add(figure);

  const coat = new MeshStandardMaterial({color: "#366965", roughness: 0.86});
  const ivory = new MeshStandardMaterial({color: "#fff3d7", roughness: 0.95});
  const mask = new MeshStandardMaterial({color: "#b5b49d", roughness: 0.9});
  const ink = new MeshStandardMaterial({color: "#263144", roughness: 0.9});
  const scarf = new MeshStandardMaterial({color: "#c56950", roughness: 0.87});
  const sphere = new SphereGeometry(1, 20, 14);
  const meshes:Mesh[] = [];

  function part(parent:Group, geometry:BufferGeometry, material:MeshStandardMaterial, x:number, y:number, z:number):Mesh<BufferGeometry, MeshStandardMaterial>{
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    parent.add(mesh);
    meshes.push(mesh);
    return mesh;
  }

  part(figure, sphere, coat, 0, 0.43, 0).scale.set(0.21, 0.26, 0.155);
  part(figure, sphere, ivory, 0, 0.77, 0).scale.set(0.198, 0.215, 0.18);
  part(figure, sphere, mask, 0, 0.755, 0.11).scale.set(0.138, 0.132, 0.082);
  for(const x of [-0.046, 0.046]){
    part(figure, sphere, ink, x, 0.77, 0.187).scale.set(0.014, 0.022, 0.011);
  }
  part(figure, new TorusGeometry(0.138, 0.047, 8, 20), scarf, 0, 0.604, 0).rotation.x = Math.PI / 2;
  const tail = part(figure, new CapsuleGeometry(0.044, 0.2, 4, 8), scarf, 0.09, 0.51, -0.17);
  tail.rotation.z = 0.46;

  const legs = [-1, 1].map((side):Group => {
    const joint = new Group();
    joint.position.set(side * 0.092, 0.29, 0);
    figure.add(joint);
    part(joint, new CapsuleGeometry(0.043, 0.12, 4, 8), ink, 0, -0.09, 0);
    part(joint, sphere, ink, 0, -0.242, 0.035).scale.set(0.062, 0.047, 0.093);
    return joint;
  });
  const arms = [-1, 1].map((side):Group => {
    const joint = new Group();
    joint.position.set(side * 0.16, 0.54, 0);
    joint.rotation.z = side * 0.23;
    figure.add(joint);
    part(joint, new CapsuleGeometry(0.045, 0.12, 4, 8), coat, 0, -0.08, 0);
    part(joint, sphere, ivory, 0, -0.173, 0).scale.setScalar(0.048);
    return joint;
  });

  let stride = 0;
  let weight = 0;
  let climbWeight = 0;
  let climbSwing = 0;
  let onOverlay = false;

  function pose(position:Vector3, heading:number, walking:boolean, crossing:boolean, delta:number, time:number, climbing:boolean, climbPhase:number):void{
    root.position.copy(position);
    root.rotation.y = heading;
    weight = MathUtils.damp(weight, Number(walking && !climbing), 20, delta);
    climbWeight = MathUtils.damp(climbWeight, Number(climbing), 21, delta);
    if(climbing) climbSwing = Math.sin(climbPhase * Math.PI * 6);
    stride += delta * 16;
    const swing = Math.sin(stride) * weight;
    figure.position.y = Math.abs(swing) * 0.052;
    figure.position.z = climbWeight * 0.024;
    figure.rotation.z = swing * 0.04 + climbSwing * climbWeight * 0.045;
    for(let i = 0; i < 2; i++){
      const side = i * 2 - 1;
      legs[i].position.y = 0.29 + Math.max(0, side * climbSwing) * climbWeight * 0.055;
      legs[i].rotation.x = -side * swing * 0.67 - climbWeight * (0.47 + side * climbSwing * 0.33);
      arms[i].rotation.x = side * swing * 0.42 - climbWeight * (1.94 - side * climbSwing * 0.48);
      arms[i].rotation.z = side * MathUtils.lerp(0.23, 0.09, climbWeight);
    }
    tail.rotation.x = -0.42 - 0.12 * Math.sin(time * 5) - weight * 0.3;

    if(onOverlay !== crossing){
      onOverlay = crossing;
      for(const mesh of meshes){
        mesh.layers.set(crossing ? 1 : 0);
        mesh.castShadow = !crossing;
      }
    }
  }

  return {root, pose};
}
