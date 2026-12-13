(function () {
    "use strict";

    var wasGenerating = false;
    var lastPlayedTime = 0;
    var DEBOUNCE_MS = 1000;
    var POLL_INTERVAL_MS = 1000;
    var pollTimer = null;

    function getSoundUrls() {
        var urls = [];
        var soundFile = "notification.mp3";
        if (typeof opts !== "undefined" && opts.notification_sound_file) {
            soundFile = opts.notification_sound_file;
        }

        urls.push("/file=" + soundFile);

        if (typeof opts !== "undefined" && opts.notification_sound_builtin_path) {
            var builtinBase = opts.notification_sound_builtin_path;
            urls.push("/file=" + builtinBase + "/" + soundFile);

            var nameWithoutExt = soundFile.replace(/\.[^.]+$/, "");
            urls.push("/file=" + builtinBase + "/" + nameWithoutExt + ".wav");
            urls.push("/file=" + builtinBase + "/" + nameWithoutExt + ".mp3");
        }

        return urls;
    }

    function getVolume() {
        if (typeof opts !== "undefined" && opts.notification_sound_volume !== undefined) {
            var v = parseFloat(opts.notification_sound_volume);
            if (!isNaN(v)) return v;
        }
        return 0.8;
    }

    function isEnabled() {
        if (typeof opts !== "undefined" && opts.notification_sound_enabled !== undefined) {
            return opts.notification_sound_enabled;
        }
        return true;
    }

    function tryPlaySound(urls, index) {
        if (index >= urls.length) {
            console.warn("[Notification Sound] All sound file URLs failed");
            return;
        }

        var url = urls[index];
        var volume = getVolume();
        var audio = new Audio(url);
        audio.volume = Math.max(0, Math.min(1, volume));

        var onCanPlay = function () {
            audio.removeEventListener("canplaythrough", onCanPlay);
            audio.removeEventListener("error", onError);
            audio.play().catch(function (err) {
                console.warn("[Notification Sound] Play failed:", err.message);
            });
        };

        var onError = function () {
            audio.removeEventListener("canplaythrough", onCanPlay);
            audio.removeEventListener("error", onError);
            tryPlaySound(urls, index + 1);
        };

        audio.addEventListener("canplaythrough", onCanPlay);
        audio.addEventListener("error", onError);
        audio.load();
    }

    function playNotificationSound() {
        if (!isEnabled()) return;

        var now = Date.now();
        if (now - lastPlayedTime < DEBOUNCE_MS) return;
        lastPlayedTime = now;

        var urls = getSoundUrls();
        tryPlaySound(urls, 0);
    }

    function checkProgress() {
        var xhr = new XMLHttpRequest();
        xhr.open("GET", "/sdapi/v1/progress", true);
        xhr.onreadystatechange = function () {
            if (xhr.readyState !== 4) return;
            if (xhr.status !== 200) return;

            try {
                var data = JSON.parse(xhr.responseText);
                var state = data.state || {};
                var isJobRunning = !!state.job;

                if (isJobRunning) {
                    wasGenerating = true;
                } else if (wasGenerating) {
                    wasGenerating = false;
                    playNotificationSound();
                }
            } catch (e) {
                // ignore parse errors
            }
        };
        xhr.send();
    }

    function startPolling() {
        if (pollTimer) return;
        checkProgress();
        pollTimer = setInterval(checkProgress, POLL_INTERVAL_MS);
    }

    startPolling();
})();
