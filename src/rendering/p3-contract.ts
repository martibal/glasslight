// Semantic integration contract: no creative file formats or third-party resources assumed.
export type P3View = 'Discover' | 'Focus' | 'Celebrate';
export type PaneState = 0 | 1 | 3; // empty, frost, light
export type P3RewardLevel = 0 | 1 | 2 | 3 | 4 | 5;
export interface P3BoardPresentation {
 id:string; k:number; n:number; reg:readonly number[]; given:readonly number[]; open?:boolean;
}
export interface P3HintPresentation {
 level:number; focus:readonly number[]; reason:string|null;
 action:{type:'light'|'frost'|'clear';cells:readonly number[]}|null;
}
export interface P3SceneSnapshot {
 board:P3BoardPresentation; cells:readonly PaneState[]; face:number; faces:readonly boolean[];
 regions:readonly number[]; conflicts:readonly (readonly [number,number,string])[];
 hint:P3HintPresentation|null; world:Readonly<Record<string,boolean>>; position:number; focus:boolean;
 view?:P3View; motion:boolean; rewardLevel:P3RewardLevel; // nonzero is a synthetic Master override only
}
export interface P3ScenePort {render(snapshot:P3SceneSnapshot):void;dispose():void}
export interface P3SceneInput {onCell(cell:number,kind?:'frost'):void;onFace(face:number,kind:'direct'|'swipe'|'surface'|'hint'):void}
export interface P3Settings {sound:boolean;music:boolean;haptics:boolean;motion:boolean}
export interface P3AudioPort {unlock?():Promise<void>;configure(settings:P3Settings):void;feedback(level:P3RewardLevel,action?:'light'|'frost'|'clear'):void;pause(hidden:boolean):void;dispose():void}
// The adapter receives authored resources by semantic slot after the package is available.
// Actual URI/format/atlas schema is intentionally not frozen in advance.
export interface P3CreativeSlots<T=unknown> {
 environment:{foreground:T;buildings:T;background:T;sky:T};
 glass:{empty:T;lit:T;frost:T;given:T;regionPattern:T;conflict:T;hint:T};
 projection:{reversible:T;permanent:T}; worldChanges:Readonly<Record<string,T>>;
 camera:{discover:T;focus:T;celebrate:T}; movement:{normal:T;reduced:T};
 sound:{action:T;region:T;face:T;completion:T;world:T}; music:T; haptics:T;
}
