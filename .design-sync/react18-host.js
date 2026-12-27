/* Lets this React 19 build run on a React 18 host: passes `ref` through to function components, and lets <Context> act as its provider.
 * A component is only swapped for a ref-forwarding copy on an element that carries a ref. Every other element keeps its
 * own type, because compound components pick their parts by type (Tabs/Tab, table parts, a Button in a Section header). */
(function(R){ if(!R||parseInt(R.version,10)>=19) return;
 var cache=new WeakMap(), make=R.createElement, clone=R.cloneElement;
 function forwarding(t){
  var memo=t&&t.$$typeof===Symbol.for('react.memo'), f=memo?t.type:t;
  if(typeof f!=='function'||(f.prototype&&f.prototype.isReactComponent)) return t;
  var w=cache.get(t); if(w) return w;
  w=R.forwardRef(function(p,ref){ return f(ref?Object.assign({},p,{ref:ref}):p); });
  if(memo) w=R.memo(w,t.compare);
  for(var k in t) if(!(k in w)) w[k]=t[k];
  cache.set(t,w); return w; }
 /* React 19 code reads a `ref` off an element's props, such as to merge it with its own when it clones a trigger. */
 function refProp(el){ if(!el||el.ref==null||typeof el.ref==='string'||typeof el.type==='string') return el;
  var d=Object.getOwnPropertyDescriptors(el);
  d.props={value:Object.assign({},el.props,{ref:el.ref}),enumerable:true};
  return Object.create(Object.prototype,d); }
 R.createElement=function(){ var a=Array.prototype.slice.call(arguments), t=a[0];
  if(t&&t.$$typeof===Symbol.for('react.context')) a[0]=t.Provider;
  else if(a[1]&&'ref' in a[1]) a[0]=forwarding(t);
  return refProp(make.apply(R,a)); };
 /* A trigger or slot gets its ref from a clone, after it was made without one. */
 R.cloneElement=function(){ var a=Array.prototype.slice.call(arguments), el=a[0];
  if(a[1]&&a[1].ref!=null&&el){ var t=forwarding(el.type);
   if(t!==el.type){ var p=Object.assign({},el.props); if(el.key!=null) p.key=el.key; if(el.ref!=null) p.ref=el.ref; a[0]=make.call(R,t,p); } }
  return refProp(clone.apply(R,a)); };
})(window.React);
