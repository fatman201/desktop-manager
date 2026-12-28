/* A clock in a thread of its own. When this window lies behind others for long, Chromium lets the page's own
   timers run only once a minute; this one goes on, so a timer rings on time (js/time.js). */
setInterval(()=>postMessage(0),500);
