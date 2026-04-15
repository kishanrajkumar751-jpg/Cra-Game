using UnityEngine;
using UnityEngine.Advertisements;
using System;

/// <summary>
/// Unity Ads Manager - Production Ready
/// Game ID: 6090905
/// </summary>
public class AdsManager : MonoBehaviour,
    IUnityAdsInitializationListener,
    IUnityAdsLoadListener,
    IUnityAdsShowListener
{
    public static AdsManager Instance { get; private set; }

    [Header("Unity Ads Config")]
    [SerializeField] private string _gameId      = "6090905";
    [SerializeField] private bool   _testMode    = false;

    [Header("Ad Unit IDs")]
    [SerializeField] private string _bannerId       = "Banner_Android";
    [SerializeField] private string _interstitialId = "Interstitial_Android";
    [SerializeField] private string _rewardedId     = "Rewarded_Android";

    private bool _initialized      = false;
    private bool _interstitialReady = false;
    private bool _rewardedReady    = false;

    private Action        _onInterDone;
    private Action<bool>  _onRewardDone;

    void Awake() {
        if (Instance != null) { Destroy(gameObject); return; }
        Instance = this;
        DontDestroyOnLoad(gameObject);
    }

    void Start() => Advertisement.Initialize(_gameId, _testMode, this);

    // ---- Init Callbacks ----
    public void OnInitializationComplete() {
        _initialized = true;
        Debug.Log("[Ads] ✅ Initialized");
        LoadInterstitial(); LoadRewarded(); ShowBanner();
    }

    public void OnInitializationFailed(UnityAdsInitializationError e, string msg)
        => Debug.LogError($"[Ads] ❌ Init failed: {e} - {msg}");

    // ---- Banner ----
    public void ShowBanner() {
        if (!_initialized) return;
        Advertisement.Banner.SetPosition(BannerPosition.BOTTOM_CENTER);
        var opts = new BannerLoadOptions {
            loadCallback  = () => Advertisement.Banner.Show(_bannerId),
            errorCallback = (msg) => Debug.LogWarning($"[Ads] Banner err: {msg}")
        };
        Advertisement.Banner.Load(_bannerId, opts);
    }

    public void HideBanner() => Advertisement.Banner.Hide();

    // ---- Interstitial ----
    private void LoadInterstitial() {
        _interstitialReady = false;
        Advertisement.Load(_interstitialId, this);
    }

    public void ShowInterstitial(Action onDone = null) {
        if (!_initialized || !_interstitialReady) { onDone?.Invoke(); return; }
        _onInterDone = onDone;
        Advertisement.Show(_interstitialId, this);
    }

    // ---- Rewarded ----
    private void LoadRewarded() {
        _rewardedReady = false;
        Advertisement.Load(_rewardedId, this);
    }

    public void ShowRewarded(Action<bool> onDone = null) {
        if (!_initialized || !_rewardedReady) { onDone?.Invoke(false); return; }
        _onRewardDone = onDone;
        Advertisement.Show(_rewardedId, this);
    }

    public bool IsRewardedReady     => _rewardedReady;
    public bool IsInterstitialReady => _interstitialReady;

    // ---- Load Callbacks ----
    public void OnUnityAdsAdLoaded(string id) {
        if (id == _interstitialId) _interstitialReady = true;
        if (id == _rewardedId)     _rewardedReady     = true;
        Debug.Log($"[Ads] ✅ Loaded: {id}");
    }

    public void OnUnityAdsFailedToLoad(string id, UnityAdsLoadError e, string msg) {
        Debug.LogWarning($"[Ads] Load fail [{id}]: {msg}");
        if (id == _interstitialId) Invoke(nameof(LoadInterstitial), 10f);
        if (id == _rewardedId)     Invoke(nameof(LoadRewarded),     10f);
    }

    // ---- Show Callbacks ----
    public void OnUnityAdsShowComplete(string id, UnityAdsShowCompletionState state) {
        bool finished = state == UnityAdsShowCompletionState.COMPLETED;

        if (id == _interstitialId) {
            _interstitialReady = false;
            _onInterDone?.Invoke(); _onInterDone = null;
            LoadInterstitial();
        }
        if (id == _rewardedId) {
            _rewardedReady = false;
            _onRewardDone?.Invoke(finished); _onRewardDone = null;
            LoadRewarded();
            if (finished) Debug.Log("[Ads] 🎁 Reward granted!");
        }
    }

    public void OnUnityAdsShowFailure(string id, UnityAdsShowError e, string msg) {
        Debug.LogError($"[Ads] Show fail [{id}]: {msg}");
        if (id == _interstitialId) { _onInterDone?.Invoke();       _onInterDone  = null; LoadInterstitial(); }
        if (id == _rewardedId)     { _onRewardDone?.Invoke(false); _onRewardDone = null; LoadRewarded(); }
    }

    public void OnUnityAdsShowStart(string id)  => Debug.Log($"[Ads] ▶ Start: {id}");
    public void OnUnityAdsShowClick(string id)  => Debug.Log($"[Ads] 👆 Click: {id}");
}