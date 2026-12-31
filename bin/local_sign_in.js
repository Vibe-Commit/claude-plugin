import{IngestCredential as n,AccessToken as s,RefreshToken as t,INGEST_TOKEN_PREFIX as c,saveCredential as a}from"./credential.js";import{LOCAL_ORIGIN as o}from"./mode.js";
import{saveSession as r}from"./oauth/session.js";const i=Date.UTC(9999,0);function p(e){a(e,new n(`${c}local-mode-no-account`,"file"));r(e,{tokens:{access:new s(
"local.mode.no-account"),refresh:new t("local-mode-no-account"),expiresAtMs:i,scope:""},issuer:o,tokenEndpoint:`${o}/oauth/token`})}export{p as saveLocalSignIn};
