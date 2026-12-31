const t=["auth","connect","scan","backfill","status","off","why","read","resume","report","erase","machines","integrations","finalize"];const n={"SET UP":["conn\
ect","backfill","auth"],CHECK:["status","scan","why","read","resume","report"],CHANGE:["off","erase","machines","integrations","finalize"]};function a(e){return t.
includes(e)}export{t as VERBS,n as VERB_GROUPS,a as isVerb};
