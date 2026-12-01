(function () {
  'use strict';

  var header = document.getElementById('header');
  var toggle = document.querySelector('.l-header__toggle');
  var gnav = document.getElementById('gnav');
  var pagetop = document.querySelector('.pagetop');

  /* ---- スクロール時：ヘッダー背景 / ページトップ表示 ---- */
  function onScroll() {
    var y = window.pageYOffset || document.documentElement.scrollTop;
    header.classList.toggle('is-scrolled', y > 60);
    if (pagetop) pagetop.classList.toggle('is-show', y > 600);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- SPメニュー ---- */
  function setMenu(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く');
    gnav.classList.toggle('is-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (toggle && gnav) {
    toggle.addEventListener('click', function () {
      setMenu(toggle.getAttribute('aria-expanded') !== 'true');
    });
    gnav.addEventListener('click', function (e) {
      if (e.target.closest('a')) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
    window.matchMedia('(min-width: 1025px)').addEventListener('change', function () { setMenu(false); });
  }

  /* ---- スクロールで表示（data-reveal）：画面に入ったら is-inview を付与 ---- */
  var revealEls = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    // display: contents の要素は箱を持たず交差判定されないため、最初の子要素を代わりに監視する
    var proxies = new Map();
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          (proxies.get(e.target) || e.target).classList.add('is-inview');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -25% 0px' });
    // スマホ：アンケートのカードと吹き出しを 1→6 の順に1つずつ表示する
    var seqEls = [];
    var seqArticle = document.querySelector('article.survey');
    if (seqArticle && window.matchMedia('(max-width: 767px)').matches) {
      var seqCards = seqArticle.querySelectorAll('.survey__list > .survey__item');
      var seqBubbles = seqArticle.querySelectorAll('.survey__bubbles > li');
      for (var i = 0; i < seqCards.length; i++) {
        seqEls.push(seqCards[i]);
        if (seqBubbles[i]) seqEls.push(seqBubbles[i]);
      }
      var seqReady = [], seqNext = 0, seqBusy = false;
      var seqPump = function () {
        if (seqBusy || seqNext >= seqEls.length || !seqReady[seqNext]) return;
        seqBusy = true;
        seqEls[seqNext].classList.add('is-inview');
        seqNext++;
        setTimeout(function () { seqBusy = false; seqPump(); }, 450);
      };
      var seqIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { seqReady[seqEls.indexOf(e.target)] = true; seqIo.unobserve(e.target); }
        });
        seqPump();
      }, { threshold: 0.1, rootMargin: '0px 0px -25% 0px' });
      seqEls.forEach(function (el) { seqIo.observe(el); });
    }

    revealEls.forEach(function (el) {
      if (seqEls.length && (seqEls.indexOf(el) !== -1 || el.classList.contains('survey__bubbles'))) return;
      var target = el;
      if (getComputedStyle(el).display === 'contents' && el.firstElementChild) {
        target = el.firstElementChild;
        proxies.set(target, el);
      }
      io.observe(target);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('is-inview'); });
  }

  /* ---- パートナー店舗 MORE ---- */
  var moreBtn = document.querySelector('[data-shops-more]');
  var moreItems = document.querySelectorAll('.shops [data-more]');
  if (moreBtn && moreItems.length) {
    var setMore = function (open) {
      moreItems.forEach(function (li) { li.hidden = !open; });
      moreBtn.setAttribute('aria-expanded', String(open));
      moreBtn.textContent = open ? 'CLOSE' : 'MORE';
    };
    moreBtn.hidden = false;
    setMore(false);
    moreBtn.addEventListener('click', function () {
      setMore(moreBtn.getAttribute('aria-expanded') !== 'true');
    });
  }

  /* ---- ヒーロー背景動画：動きを減らす設定の人には自動再生しない ---- */
  var heroVideo = document.querySelector('.hero__video');
  var heroInView = true;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* スマホ幅（767px以下）と「動きを減らす」設定では自動再生せず、読み込みもしない（通信量対策）。
     PCのみ、読み込み＋自動再生する。 */
  var heroAutoplay = !!heroVideo && !reduceMotion && window.matchMedia('(min-width: 768px)').matches;
  if (heroAutoplay) {
    heroVideo.preload = 'auto';
    heroVideo.play().catch(function () {});
  }

  /* ---- 画面外に出たらヒーロー動画を停止、戻ったら再開 ---- */
  if (heroVideo && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      heroInView = entries[0].isIntersecting;
      var modalOpen = document.getElementById('video-modal') && document.getElementById('video-modal').open;
      if (heroInView) {
        if (heroAutoplay && !modalOpen) heroVideo.play().catch(function () {});
      } else {
        heroVideo.pause();
      }
    }, { threshold: 0 }).observe(heroVideo);
  }

  /* ---- 動画モーダル ----
     index.html の .modal__video[data-src] に動画URLを入れると再生されます。
     data-type="mp4"（既定） or "iframe"（YouTube/Vimeoの埋め込みURL） */
  var modal = document.getElementById('video-modal');
  if (modal && typeof modal.showModal === 'function') {
    var holder = modal.querySelector('.modal__video');
    var mount = function () {
      var src = holder.getAttribute('data-src');
      /* スマホ幅は軽量版の動画を使う */
      var srcSp = holder.getAttribute('data-src-sp');
      if (srcSp && window.matchMedia('(max-width: 767px)').matches) src = srcSp;
      if (!src || holder.firstChild) return;
      if (holder.getAttribute('data-type') === 'iframe') {
        var f = document.createElement('iframe');
        f.src = src; f.allow = 'autoplay; fullscreen'; f.allowFullscreen = true; f.title = '動画';
        holder.appendChild(f);
      } else {
        var v = document.createElement('video');
        v.src = src; v.controls = true; v.playsInline = true;
        holder.appendChild(v);
        v.play().catch(function () {});
      }
    };
    var unmount = function () { holder.textContent = ''; };

    document.querySelectorAll('[data-video-open]').forEach(function (btn) {
      btn.addEventListener('click', function () { modal.showModal(); mount(); });
    });
    modal.querySelector('[data-video-close]').addEventListener('click', function () { modal.close(); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });
    modal.addEventListener('close', unmount);

    /* モーダル再生中はヒーロー背景動画を一時停止（音の重複・負荷対策） */
    if (heroVideo) {
      modal.addEventListener('close', function () { if (heroInView && heroAutoplay) heroVideo.play().catch(function () {}); });
      document.querySelectorAll('[data-video-open]').forEach(function (btn) {
        btn.addEventListener('click', function () { heroVideo.pause(); });
      });
    }
  }
})();
