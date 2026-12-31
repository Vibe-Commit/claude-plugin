function s(e,n,t){if(e==="scan"||n.includes("--help")||n.includes("-h"))return false;if(n.includes("--local"))return false;return!(e==="auth"&&(n.includes("--st\
din")||!t.stdinIsTty))}export{s as verbStartRetryRuns};
