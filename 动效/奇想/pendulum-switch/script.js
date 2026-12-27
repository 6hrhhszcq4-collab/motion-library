/* 奇想 · 摆锤切屏 (pendulum-switch)
 * 一整条摆锤线就是画面切换的分界线。
 * 上方只看得见一条长线，线的靠下位置挂着一颗圆锤；大摆锤从画面外摆进来，
 * 摆过整块舞台再出去。线在左边时左边是原画面、右边是新画面；下一摆反向，
 * 线在右边时右边是原画面、左边是新画面（跟着摆动方向走）。
 */
(function () {
  'use strict';

  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function prefersReduced() { return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

  function initSwing(root) {
    if (root.__mlPswing) return;
    root.__mlPswing = true;
    var stage = root.querySelector('.ml-pswing__stage');
    var button = root.querySelector('[data-ml-pswing-toggle]');
    var sr = root.querySelector('[data-ml-pswing-sr]');
    var screens = {
      a: root.querySelector('.ml-pswing__screen--a'),
      b: root.querySelector('.ml-pswing__screen--b'),
    };
    if (!stage || !screens.a || !screens.b) return;
    var labels = {
      a: (screens.a.querySelector('.ml-pswing__title') || {}).textContent || '原画面',
      b: (screens.b.querySelector('.ml-pswing__title') || {}).textContent || '新画面',
    };
    // 数学角度：0 为竖直；正为向右倾。摆锤的悬挂点在舞台上方(画面外)。
    var geo = { w: 0, h: 330, px: 240, py: 79, pivotY: -79, max: 1.2, bob: 20 };
    var angle = 0;
    var current = 'a';
    var direction = 'rtl'; // 第一次：从右往左；之后交替 ltr / rtl
    var busy = false;
    var raf = 0;

    function measure() {
      var rect = stage.getBoundingClientRect();
      if (rect.width < 20 || rect.height < 20) return false;
      var w = rect.width;
      var h = rect.height;
      var py = Math.max(56, h * 0.24);
      var bob = clamp(w * 0.045, 14, 22);
      // 保证两端时整条线完全在舞台外：顶边的入画点 ≥ w / ≤ 0。
      var max = Math.atan((w * 0.54) / py);
      var bobL = py + h * 0.8;
      var ray = py + h + 80;
      geo = { w: w, h: h, px: w / 2, py: py, pivotY: -py, max: max, bob: bob };
      root.style.setProperty('--ps-pivot-x', w / 2 + 'px');
      root.style.setProperty('--ps-pivot-y', -py + 'px');
      root.style.setProperty('--ps-ray', ray + 'px');
      root.style.setProperty('--ps-bob', bob + 'px');
      root.style.setProperty('--ps-bob-l', bobL + 'px');
      return true;
    }

    function setAngle(value) {
      angle = value;
      // CSS rotate 的正方向是逆时针；对朝下的摆杆来说，rotate(+a) 会让它向左倾。
      root.style.setProperty('--ps-angle', (-value) + 'rad');
    }

    function startAngle(dir) {
      return dir === 'rtl' ? geo.max : -geo.max;
    }

    // 计算旧画面在舞台矩形内被半平面切出的多边形。
    // 线过悬挂点 (px, pivotY)，方向 (sinθ, cosθ)；法向 (cosθ, -sinθ)。
    // f = (x-px)·cosθ - (y-pivotY)·sinθ。θ>0 时 f<0 是线的左侧。
    // 从右往左摆：旧画面在线的左侧(f<=0)；从左往右摆：旧画面在线的右侧(f>=0)。
    function oldPolygon(dir) {
      var cos = Math.cos(angle);
      var sin = Math.sin(angle);
      var sign = dir === 'rtl' ? -1 : 1;
      var px = geo.px;
      var pivotY = geo.pivotY;
      var w = geo.w;
      var h = geo.h;
      function f(x, y) {
        return sign * ((x - px) * cos - (y - pivotY) * sin);
      }
      var rect = [[0, 0], [w, 0], [w, h], [0, h]];
      var values = rect.map(function (p) { return f(p[0], p[1]); });
      var out = [];
      for (var i = 0; i < 4; i += 1) {
        var j = (i + 3) % 4;
        var cur = rect[i];
        var prev = rect[j];
        var vc = values[i];
        var vp = values[j];
        if (vc >= 0) {
          if (vp < 0) {
            var t = vp / (vp - vc);
            out.push([prev[0] + (cur[0] - prev[0]) * t, prev[1] + (cur[1] - prev[1]) * t]);
          }
          out.push(cur);
        } else if (vp >= 0) {
          var tt = vp / (vp - vc);
          out.push([prev[0] + (cur[0] - prev[0]) * tt, prev[1] + (cur[1] - prev[1]) * tt]);
        }
      }
      return out;
    }

    function clipToPolygon(el, poly) {
      if (poly.length < 3) {
        el.style.clipPath = 'inset(0 100% 0 0)';
        return;
      }
      el.style.clipPath = 'polygon(' + poly.map(function (p) {
        return p[0].toFixed(2) + 'px ' + p[1].toFixed(2) + 'px';
      }).join(', ') + ')';
    }

    function classes(currentKey, targetKey) {
      var keys = ['a', 'b'];
      for (var i = 0; i < keys.length; i += 1) {
        var key = keys[i];
        var el = screens[key];
        el.classList.toggle('is-current', key === currentKey);
        el.classList.toggle('is-next', key === targetKey);
        el.style.clipPath = 'none';
        el.setAttribute('aria-hidden', String(key !== currentKey));
      }
    }

    function updateUi() {
      var next = current === 'a' ? 'b' : 'a';
      var dirText = direction === 'rtl' ? '从右往左' : '从左往右';
      if (button) {
        button.textContent = current === 'a' ? '摆到 B' : '摆回 A';
        button.setAttribute('aria-label', '大摆锤' + dirText + '摆过，切换到' + labels[next]);
      }
      if (sr) {
        sr.textContent = '当前显示：' + labels[current] + '。点击「' + (button ? button.textContent : '切换') + '」或舞台，大摆锤会' + dirText + '摆过：线的' +
          (direction === 'rtl' ? '左' : '右') + '边是原来的「' + labels[current] + '」，' +
          (direction === 'rtl' ? '右' : '左') + '边是新的「' + labels[next] + '」。';
      }
      root.setAttribute('data-current', current);
      root.setAttribute('data-direction', direction);
      root.setAttribute('data-ml-pswing-state', 'idle');
    }

    function finish() {
      current = current === 'a' ? 'b' : 'a';
      direction = direction === 'rtl' ? 'ltr' : 'rtl';
      // 此刻 angle 恰好是下一摆的起始角：摆锤停在画面外，等待下一次摆过来。
      classes(current, null);
      busy = false;
      if (button) button.disabled = false;
      updateUi();
    }

    function instant() {
      current = current === 'a' ? 'b' : 'a';
      direction = direction === 'rtl' ? 'ltr' : 'rtl';
      setAngle(startAngle(direction));
      classes(current, null);
      busy = false;
      if (button) button.disabled = false;
      updateUi();
    }

    function swing() {
      if (busy) return;
      if (!geo.w && !measure()) return;
      if (prefersReduced()) { instant(); return; }
      window.cancelAnimationFrame(raf);
      busy = true;
      root.setAttribute('data-ml-pswing-state', 'swinging');
      if (button) button.disabled = true;
      var oldKey = current;
      var nextKey = oldKey === 'a' ? 'b' : 'a';
      var oldEl = screens[oldKey];
      var nextEl = screens[nextKey];
      classes(oldKey, nextKey);
      oldEl.setAttribute('aria-hidden', 'false');
      nextEl.setAttribute('aria-hidden', 'true');
      var from = startAngle(direction);
      var to = -from;
      var duration = 1150;
      var start = performance.now();

      function tick(now) {
        var t = clamp((now - start) / duration, 0, 1);
        // 半周期单摆：从一侧的极限摆到另一侧的极限，中间最快。
        var value = from * Math.cos(Math.PI * t);
        setAngle(value);
        clipToPolygon(oldEl, oldPolygon(direction));
        if (t < 1) {
          raf = window.requestAnimationFrame(tick);
        } else {
          setAngle(to);
          oldEl.style.clipPath = 'inset(0 100% 0 0)';
          finish();
        }
      }
      setAngle(from);
      clipToPolygon(oldEl, oldPolygon(direction));
      raf = window.requestAnimationFrame(tick);
    }

    function resetIdle() {
      if (busy) return;
      var oldW = geo.w;
      var oldH = geo.h;
      if (!measure()) return;
      if (Math.abs(oldW - geo.w) >= 1 || Math.abs(oldH - geo.h) >= 1) {
        classes(current, null);
        setAngle(startAngle(direction));
        updateUi();
      }
    }

    if (button) {
      button.addEventListener('click', function (event) {
        event.stopPropagation();
        swing();
      });
    }
    stage.addEventListener('click', swing);

    if (measure()) {
      classes(current, null);
      setAngle(startAngle(direction));
      if (button) button.disabled = false;
      root.setAttribute('data-ml-pswing-ready', 'true');
      updateUi();
    }

    if (typeof ResizeObserver === 'function') {
      var ro = new ResizeObserver(resetIdle);
      ro.observe(stage);
    } else {
      window.addEventListener('resize', resetIdle);
    }
  }

  function initAll() {
    var roots = document.querySelectorAll('[data-ml-pswing]');
    for (var i = 0; i < roots.length; i += 1) initSwing(roots[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initAll);
  else initAll();
})();
