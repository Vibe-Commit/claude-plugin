import{spawn as I}from"node:child_process";import{outboxHasWork as T}from"./commit_outbox.js";import{uploaderAlive as E}from"./hooks/fire_lock.js";import{personsEnv as i}from"./mode.js";
import{ingestUrl as u}from"./post.js";import{uploadIdentity as G}from"./upload_account.js";const s=new Set(["GIT_ALTERNATE_OBJECT_DIRECTORIES","GIT_CONFIG","GIT\
_CONFIG_PARAMETERS","GIT_CONFIG_COUNT","GIT_OBJECT_DIRECTORY","GIT_DIR","GIT_WORK_TREE","GIT_IMPLICIT_WORK_TREE","GIT_GRAFT_FILE","GIT_INDEX_FILE","GIT_NO_REPLA\
CE_OBJECTS","GIT_REPLACE_REF_BASE","GIT_PREFIX","GIT_SHALLOW_FILE","GIT_COMMON_DIR","GIT_QUARANTINE_PATH"]);function c(o){const r={};for(const[t,e]of Object.entries(
o)){if(s.has(t)||/^GIT_CONFIG_(KEY|VALUE)_\d+$/.test(t))continue;r[t]=e}return r}function f(o,r,t,e=[]){if(o===void 0||o==="")return;try{const _=I(process.execPath,
[o,"__upload-worker",...e],{detached:true,stdio:"ignore",windowsHide:true,cwd:r,env:c(i(t))});_.on("error",()=>{});_.unref()}catch{}}function A(o,r,t,e=false){try{
const _=u(t);if(_===null)return false;const n=G(r,{url:_,env:t});if(e&&!T(r,n))return false;if(E(r,n))return false;f(o,r,t);return true}catch{return false}}export{f as spawnUploader,A as wakeUploader,c as withoutGitLocalEnv};
