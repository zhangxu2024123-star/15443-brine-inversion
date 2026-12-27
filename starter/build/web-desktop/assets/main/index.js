System.register("chunks:///_virtual/Boot.ts",["./rollupPluginModLoBabelHelpers.js","cc"],(function(o){var e,t,n,r,i,a,l,s;return{setters:[function(o){e=o.inheritsLoose},function(o){t=o.cclegacy,n=o._decorator,r=o.Node,i=o.Graphics,a=o.Color,l=o.Label,s=o.Component}],execute:function(){var c;t._RF.push({},"bb50fChKURSqq2fUZSULOpn","Boot",void 0);o("Boot",n.ccclass("Boot")(c=function(o){function t(){return o.apply(this,arguments)||this}return e(t,o),t.prototype.start=function(){var o=new r("Workshop");this.node.addChild(o),o.layer=this.node.layer;var e=o.addComponent(i);e.fillColor=new a(14,31,52),e.rect(-640,-360,1280,720),e.fill();var t=new r("Brief");this.node.addChild(t),t.layer=o.layer;var n=t.addComponent(l);n.string="WORKSHOP  /  15443     +     TODO   BUILD THE GAME",n.fontSize=32,console.log("Workshop ready")},t}(s))||c);t._RF.pop()}}}));

System.register("chunks:///_virtual/main",["./Boot.ts"],(function(){return{setters:[null],execute:function(){}}}));

(function(r) {
  r('virtual:///prerequisite-imports/main', 'chunks:///_virtual/main'); 
})(function(mid, cid) {
    System.register(mid, [cid], function (_export, _context) {
    return {
        setters: [function(_m) {
            var _exportObj = {};

            for (var _key in _m) {
              if (_key !== "default" && _key !== "__esModule") _exportObj[_key] = _m[_key];
            }
      
            _export(_exportObj);
        }],
        execute: function () { }
    };
    });
});