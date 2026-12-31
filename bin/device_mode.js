function r(n,t){const u=n[t];return u!==void 0&&u.trim()!==""}function e(n,t){if(r(n,"SSH_CONNECTION")||r(n,"SSH_TTY"))return"ssh";if(t==="linux"&&!r(n,"DISPLAY")&&
!r(n,"WAYLAND_DISPLAY"))return"no-display";return null}export{e as headlessReason};
