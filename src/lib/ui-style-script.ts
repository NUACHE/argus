// Shared by the server layout (inline <head> script) and the client hook, so
// it must not be a "use client" module.

export const UI_STYLE_KEY = "argus-style";

/** Runs in <head> before the page renders. Must stay self-contained. */
export const uiStyleInitScript = `(function(){try{var s=localStorage.getItem("${UI_STYLE_KEY}");if(s==="brutal"){document.documentElement.setAttribute("data-style","brutal")}}catch(e){}})();`;
