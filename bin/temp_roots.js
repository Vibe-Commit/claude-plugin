import{realpathSync as t}from"node:fs";import{tmpdir as e}from"node:os";const p=["/tmp","/private/tmp","/var/folders","/private/var/folders","/var/tmp","/privat\
e/var/tmp"];function a(r){try{return t(r)}catch{return r}}function n(r=e()){return[r,...p].map(a)}export{p as TEMP_ROOT_NAMES,n as defaultTempRoots,a as safeRealpath};
