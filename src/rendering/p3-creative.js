// Only runtime media is imported; source files and the audition are never bundled.
const urls=import.meta.glob(['/creative/p3/assets/world/*.png','/creative/p3/assets/glass/*.png','/creative/p3/assets/geometry/*.glb','/creative/p3/assets/audio/*.{ogg,m4a}','!/creative/p3/assets/audio/demo_the_quay.*'],{eager:true,query:'?url',import:'default'});
const uri=path=>urls['/creative/p3/assets/'+path];
export const layers=['00_sky','01_fjord','02_harbour','03_street','04_far_houses','05_near_houses','06_windows','07_foreground'];
export const sites=['first-window','first-pane','first-entrance','opposite-lantern','corner-window','joined-street'];
const world=id=>uri('world/'+id+'.png'),glass=id=>uri('glass/'+id+'.png'),audio=id=>({ogg:uri('audio/'+id+'.ogg'),aac:uri('audio/'+id+'.m4a')});
const group=id=>[0,1,2].map(i=>audio(id+'_'+i));
const patterns=Array.from({length:8},(_,i)=>glass('glass_'+i)),frost=Array.from({length:4},(_,i)=>glass('frost_'+i));
export const creativeSlots={
 environment:{sky:world(layers[0]),background:layers.slice(1,3).map(world),buildings:layers.slice(3,7).map(world),foreground:world(layers[7])},
 glass:{empty:patterns,regionPattern:patterns,lit:glass('light'),given:glass('given'),frost,conflict:glass('conflict'),hint:glass('hint'),lead:glass('lead_material'),paper:glass('paper_grain')},
 projection:{reversible:glass('projection'),permanent:sites.map(s=>world(s+'_mask'))},
 worldChanges:Object.fromEntries(sites.map(s=>[s,world(s)])),
 camera:{discover:{distance:8,duration:480},focus:{distance:4.5,duration:480},celebrate:{duration:750}},
 movement:{normal:{turn:290,settle:170,mount:350},reduced:{turn:0,settle:0,mount:0}},
 sound:{action:{light:group('light'),frost:group('frost'),clear:group('clear')},region:group('region'),face:group('face'),completion:group('completion'),world:group('world')},
 music:[audio('quay_bowed_resonator'),audio('winter_air')],haptics:{action:[8],completion:[16,32,26]},
 geometry:{housing:uri('geometry/lantern_housing.glb'),post:uri('geometry/lantern_post.glb'),radius:.4907477288111819}
};
const flatten=v=>typeof v==='string'||v===undefined?[v]:Array.isArray(v)?v.flatMap(flatten):typeof v==='object'?Object.values(v).flatMap(flatten):[];
const required=flatten([creativeSlots.environment,creativeSlots.glass,creativeSlots.projection,creativeSlots.worldChanges,creativeSlots.sound,creativeSlots.music,creativeSlots.geometry.housing,creativeSlots.geometry.post]);
const banks=[...Object.values(creativeSlots.sound.action),creativeSlots.sound.region,creativeSlots.sound.face,creativeSlots.sound.completion,creativeSlots.sound.world,creativeSlots.music].flat();
const visualRequired=flatten([creativeSlots.environment,creativeSlots.glass,creativeSlots.projection,creativeSlots.worldChanges,creativeSlots.geometry.housing,creativeSlots.geometry.post]);
export const creativeAvailable=visualRequired.every(Boolean)&&banks.every(a=>a.ogg||a.aac);
export const creativePartial=Object.keys(urls).length>0&&!creativeAvailable;
