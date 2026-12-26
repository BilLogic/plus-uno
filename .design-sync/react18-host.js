/* Lets this React 19 build run on a React 18 host: passes `ref` through to function components, and lets <Context> act as its provider. */
(function(R){ if(!R||parseInt(R.version,10)>=19) return;
 var cache=new WeakMap(), make=R.createElement;
 function wrap(t){
  if(t&&t.$$typeof===Symbol.for('react.context')) return t.Provider;
  var memo=t&&t.$$typeof===Symbol.for('react.memo'), f=memo?t.type:t;
  if(typeof f!=='function'||(f.prototype&&f.prototype.isReactComponent)) return t;
  var w=cache.get(t); if(w) return w;
  w=R.forwardRef(function(p,ref){ return f(ref?Object.assign({},p,{ref:ref}):p); });
  if(memo) w=R.memo(w,t.compare);
  for(var k in t) if(!(k in w)) w[k]=t[k];
  cache.set(t,w); return w; }
 R.createElement=function(){ var a=Array.prototype.slice.call(arguments); a[0]=wrap(a[0]); return make.apply(R,a); };
})(window.React);
