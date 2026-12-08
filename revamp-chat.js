// The website concierge answers in GHL; complete requests remain in the intake forms.
if(!location.pathname.includes('staff')){
 const css=document.createElement('link');css.rel='stylesheet';css.href='/revamp-chat.css';document.head.append(css);
 if(!document.querySelector('script[data-widget-id="6ab609a815c2d16d1378b458"]')){const script=document.createElement('script');script.src='https://widgets.leadconnectorhq.com/loader.js';script.dataset.resourcesUrl='https://widgets.leadconnectorhq.com/chat-widget/loader.js';script.dataset.widgetId='6ab609a815c2d16d1378b458';document.body.append(script);}
 const quick=document.createElement('nav');quick.className='revamp-quick';quick.setAttribute('aria-label','Quick actions');quick.innerHTML='<a href="/quote.html">Free quote</a><button type="button">Ask Mama</button><a href="tel:+18776258657">Call</a>';document.body.append(quick);
 quick.querySelector('button').onclick=()=>{const widget=window.leadConnector?.chatWidget;if(widget)widget.openWidget();else location.href='/contact.html';};
 const refresh=()=>{quick.hidden=!!document.activeElement?.matches('input,textarea,select,[contenteditable="true"]')||!!document.querySelector('details.mobile-menu[open],details.mama-mobile[open]');};document.addEventListener('focusin',refresh);document.addEventListener('focusout',()=>setTimeout(refresh,0));document.querySelectorAll('details.mobile-menu,details.mama-mobile').forEach(d=>d.addEventListener('toggle',refresh));refresh();
 document.querySelectorAll('.chat-availability').forEach(e=>e.remove());
}
