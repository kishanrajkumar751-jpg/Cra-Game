// =============================================
// ADS MANAGER - Unity Ads Web SDK
// =============================================
window.AdsManager = (function () {

    const CONFIG = {
        gameId: '6090905',
        testMode: true, // Production mein false karo
        adUnits: {
            interstitial: 'Interstitial_Android',
            rewarded:      'Rewarded_Android',
            banner:        'Banner_Android'
        }
    };

    let _initialized  = false;
    let _rewardReady  = false;
    let _interReady   = false;
    let _sdk          = null;

    // ---- Load SDK ----
    function loadSDK(callback) {
        if (typeof unityads !== 'undefined') { callback(unityads); return; }
        const urls = [
            'https://game-cdn.poki.com/unity-ads/unity-ads.js',
            'https://cdn.unityads.unity3d.com/webgl/sdk.js'
        ];
        let tried = 0;
        function tryNext() {
            if (tried >= urls.length) { console.warn('[Ads] SDK load failed.'); callback(null); return; }
            const s = document.createElement('script');
            s.src = urls[tried++];
            s.onload  = () => { console.log('[Ads] SDK loaded'); callback(typeof unityads !== 'undefined' ? unityads : null); };
            s.onerror = () => tryNext();
            document.head.appendChild(s);
        }
        tryNext();
    }

    // ---- Initialize ----
    function init() {
        loadSDK(function (sdk) {
            if (!sdk) return;
            _sdk = sdk;
            sdk.initialize(CONFIG.gameId, CONFIG.testMode, {
                onComplete: () => {
                    _initialized = true;
                    console.log('[Ads] ✅ Initialized');
                    _preloadAll();
                    _showBanner();
                },
                onFailed: (err, msg) => {
                    console.warn('[Ads] Init failed:', err, msg);
                }
            });
        });
    }

    function _preloadAll() {
        _loadInterstitial();
        _loadRewarded();
    }

    // ---- Banner ----
    function _showBanner() {
        if (!_initialized || !_sdk) return;
        _sdk.load(CONFIG.adUnits.banner, {
            onComplete: () => {
                _sdk.show(CONFIG.adUnits.banner);
                console.log('[Ads] Banner shown');
            },
            onFailed: (id, err, msg) => console.warn('[Ads] Banner failed:', msg)
        });
    }

    function hideBanner() {
        if (_sdk && _initialized) {
            try { _sdk.hide(CONFIG.adUnits.banner); } catch(e) {}
        }
    }

    // ---- Interstitial ----
    function _loadInterstitial() {
        if (!_initialized || !_sdk) return;
        _interReady = false;
        _sdk.load(CONFIG.adUnits.interstitial, {
            onComplete: () => { _interReady = true; console.log('[Ads] Interstitial ready'); },
            onFailed: (id, err, msg) => {
                console.warn('[Ads] Inter load fail:', msg);
                setTimeout(_loadInterstitial, 8000);
            }
        });
    }

    function showInterstitial(cb) {
        if (!_initialized || !_interReady) { if (cb) cb(false); return; }
        _sdk.show(CONFIG.adUnits.interstitial, {
            onStart:    () => console.log('[Ads] Inter started'),
            onComplete: () => { _interReady = false; _loadInterstitial(); if (cb) cb(true); },
            onSkipped:  () => { if (cb) cb(false); },
            onFailed:   (id, err, msg) => { console.warn('[Ads]', msg); if (cb) cb(false); }
        });
    }

    // ---- Rewarded ----
    function _loadRewarded() {
        if (!_initialized || !_sdk) return;
        _rewardReady = false;
        _sdk.load(CONFIG.adUnits.rewarded, {
            onComplete: () => { _rewardReady = true; console.log('[Ads] Rewarded ready'); },
            onFailed: (id, err, msg) => {
                console.warn('[Ads] Reward load fail:', msg);
                setTimeout(_loadRewarded, 8000);
            }
        });
    }

    function showRewarded(cb) {
        if (!_initialized || !_rewardReady) {
            // Dev mode: give reward anyway
            console.log('[Ads] Dev mode - rewarding directly');
            if (cb) cb(true);
            return;
        }
        _sdk.show(CONFIG.adUnits.rewarded, {
            onStart:    () => console.log('[Ads] Rewarded started'),
            onComplete: () => { _rewardReady = false; _loadRewarded(); if (cb) cb(true); },
            onSkipped:  () => { if (cb) cb(false); },
            onFailed:   (id, err, msg) => { console.warn('[Ads]', msg); if (cb) cb(false); }
        });
    }

    // ---- Public API ----
    return {
        init,
        showInterstitial,
        showRewarded,
        hideBanner,
        isRewardedReady: () => _rewardReady,
        isInterstitialReady: () => _interReady,
        isInitialized: () => _initialized
    };

})();