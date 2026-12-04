export const QUALITY=Object.freeze({
  LOW:Object.freeze({ambient:14,beam:16,effects:40,glow:0,mid:false,foreground:false}),
  MEDIUM:Object.freeze({ambient:36,beam:32,effects:96,glow:8,mid:true,foreground:false}),
  HIGH:Object.freeze({ambient:64,beam:48,effects:160,glow:12,mid:true,foreground:true})
});
// Renderer.setTheme accepts overrides; these are art directions, not playable sectors.
export const SECTOR_STYLES=Object.freeze({
  INFINITE:{accent:'#73EDE8',secondary:'#AC96FD',motif:'rings'},
  INPUT:{accent:'#00E5FF',secondary:'#FF405D',motif:'gates'},
  EMBEDDING:{accent:'#00E5FF',secondary:'#687AC0',motif:'matrix'},
  ATTENTION:{accent:'#00E5FF',secondary:'#A855F7',motif:'neural'},
  'MULTI-HEAD':{accent:'#00E5FF',secondary:'#A855F7',motif:'layers'},
  ENCODER:{accent:'#738FAB',secondary:'#00E5FF',motif:'processors'},
  CONTEXT:{accent:'#A855F7',secondary:'#FFC857',motif:'archives'},
  DECODER:{accent:'#A855F7',secondary:'#FF405D',motif:'fractures'},
  OUTPUT:{accent:'#FFFFFF',secondary:'#00E5FF',motif:'streams'}
});
