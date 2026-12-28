(function () {
  const E = window.AquaCityEngine;
  let state = loadState();
  let activeSection = 'dashboard';
  let activeCharts = [];
  let liveHistory = [];

  // 3D Indian Map state
  let map3dEngine = localStorage.getItem('aquacity_3d_engine') === 'google_3d' ? 'google_3d' : 'three_3d';
  let map3dScope = 'india'; // 'india' | 'butibori'
  let map3dTheme = 'dark';
  let map3dOpacity = 85;
  let map3dShowPipes = true;
  let map3dShowSensors = true;
  let map3dShowLabels = true;
  let map3dShowStates = true;
  let map3dAutoRotate = true;
  let map3dControlsRef = null;
  let map3dSpinRemaining = 0;
  let map3dSavedCam = { pos: [15, 25, 27], target: [0, 0, 0] };
  let map3dSelectedStateName = 'Maharashtra';
  let map3dSelectedZoneId = 'SEC-GUMGAON';
  let map3dSelectedHotspot = E.INDIA_WATER_HOTSPOTS[0];
  let googleMapsKey = localStorage.getItem('aquacity_google_maps_key') || '';
  let googleMapsNotice = '';
  let cleanupThree3D = null;

  // Real-time Open-Meteo Weather State (drives animated backdrop & 3D Map pin)
  const WEATHER_LOC_KEY = 'aquacity_weather_location';
  const DEFAULT_WEATHER_LOC = {
    locationName: 'Butibori',
    adminRegion: 'Maharashtra',
    country: 'India',
    lat: 20.922,
    lng: 78.997,
  };
  let savedWeatherLoc = DEFAULT_WEATHER_LOC;
  try {
    const rawLoc = localStorage.getItem(WEATHER_LOC_KEY);
    if (rawLoc) {
      const pLoc = JSON.parse(rawLoc);
      if (pLoc && typeof pLoc.lat === 'number' && typeof pLoc.lng === 'number') savedWeatherLoc = pLoc;
    }
  } catch (_) {}
  let liveWeather = null;
  let weatherLoading = false;
  let weatherError = '';
  let nearbyVillages = [];
  let nearbyReservoirs = [];
  let villagesLoading = false;
  let map3dShowVillages = true;
  let currentLang = localStorage.getItem('aquacity_language') || 'en';
  const I18N = window.AquaCityI18n || { INDIAN_LANGUAGES: [{ code: 'en', englishName: 'English', nativeName: 'English' }], t: (_, k) => k };
  function tr(key) { return I18N.t(currentLang, key); }

  // Filter / UI state
  let flowFilters = { search: '', zone: 'ALL', status: 'ALL' };
  let consumerFilters = { search: '', category: 'ALL', zone: 'ALL', sortKey: 'dailyConsumptionLiters', sortAsc: false };
  let alertFilters = { severity: 'ALL', type: 'ALL', onlyUnack: false };

  const NAV_ITEMS = [
    { id: 'dashboard', key: 'nav.dashboard', icon: 'layout-dashboard', group: 'Operations' },
    { id: 'flow', key: 'nav.flow', icon: 'activity', group: 'Operations' },
    { id: 'map3d', key: 'nav.map3d', icon: 'globe', group: 'Operations' },
    { id: 'wris', key: 'nav.wris', icon: 'waves', group: 'Operations' },
    { id: 'forecast', key: 'nav.forecast', icon: 'brain-circuit', group: 'Intelligence' },
    { id: 'allocation', key: 'nav.allocation', icon: 'sliders', group: 'Intelligence' },
    { id: 'anomalies', key: 'nav.anomalies', icon: 'shield-alert', group: 'Intelligence' },
    { id: 'reservoirs', key: 'nav.reservoirs', icon: 'database', group: 'Infrastructure' },
    { id: 'consumers', key: 'nav.consumers', icon: 'users', group: 'Infrastructure' },
    { id: 'alerts', key: 'nav.alerts', icon: 'bell', group: 'Governance' },
    { id: 'reports', key: 'nav.reports', icon: 'file-spreadsheet', group: 'Governance' },
    { id: 'admin', key: 'nav.admin', icon: 'settings', group: 'Governance' },
  ];

  const ZONE_COLORS = {
    healthy: { stroke: '#059669', fill: '#10B981', label: 'Healthy' },
    normal: { stroke: '#0284C7', fill: '#0EA5E9', label: 'Normal Supply' },
    low: { stroke: '#EA580C', fill: '#F97316', label: 'Low Supply' },
    critical: { stroke: '#E11D48', fill: '#F43F5E', label: 'Critical' },
  };

  function loadState() {
    try {
      const raw = localStorage.getItem(E.STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.zones)) {
          if (!parsed.simulationLevel) parsed.simulationLevel = parsed.simulationActive ? 'low' : 'moderate';
          return parsed;
        }
      }
    } catch (_) {}
    return E.createInitialState();
  }

  function saveState() {
    try {
      localStorage.setItem(E.STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function describeWmoCode(code) {
    if (code === 0) return 'Clear Sky';
    if (code <= 2) return 'Partly Cloudy';
    if (code === 3) return 'Overcast';
    if (code === 45 || code === 48) return 'Fog / Mist';
    if (code >= 51 && code <= 57) return 'Drizzle';
    if (code >= 61 && code <= 67) return 'Rain';
    if (code >= 71 && code <= 77) return 'Snow / Hail';
    if (code >= 80 && code <= 82) return 'Rain Showers';
    if (code >= 85 && code <= 86) return 'Heavy Showers';
    if (code >= 95) return 'Thunderstorm';
    return 'Fair Weather';
  }

  function deriveRegimeFromWeather(cur) {
    const highRunoff = cur.riverDischargeM3s > 0 && cur.riverDischargeMeanM3s > 0 && cur.riverDischargeM3s >= Math.max(25, cur.riverDischargeMeanM3s * 1.8);
    const wet =
      cur.rainMm > 0.1 ||
      cur.precipitationMm > 0.1 ||
      (cur.weatherCode >= 51 && cur.weatherCode <= 67) ||
      (cur.weatherCode >= 80 && cur.weatherCode <= 82) ||
      cur.weatherCode >= 95 ||
      highRunoff ||
      (cur.soilMoisturePct ?? 25) >= 42;
    if (wet) return 'high';
    const lowInflow = cur.riverDischargeMeanM3s > 1 && cur.riverDischargeM3s < cur.riverDischargeMeanM3s * 0.45;
    if (cur.temperatureC >= 35 || cur.humidityPct <= 28 || lowInflow || (cur.soilMoisturePct ?? 25) <= 16) return 'low';
    return 'moderate';
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
  }

  function baselineVillagesFor(lat, lng) {
    let best = E.INDIA_WATER_HOTSPOTS[0];
    let bestD = Infinity;
    E.INDIA_WATER_HOTSPOTS.forEach((sp) => {
      const d = haversineKm(lat, lng, sp.lat, sp.lng);
      if (d < bestD) { bestD = d; best = sp; }
    });
    return (best.villages || []).map((v) => ({ name: v.name, type: 'village', lat: v.lat, lng: v.lng, distanceKm: haversineKm(lat, lng, v.lat, v.lng) }));
  }

  async function fetchWeatherForCoords(loc) {
    weatherLoading = true;
    villagesLoading = true;
    weatherError = '';
    nearbyVillages = baselineVillagesFor(loc.lat, loc.lng);
    renderSidebarAndChrome();
    try {
      const wUrl = `https://api.open-meteo.com/v1/forecast?latitude=${loc.lat}&longitude=${loc.lng}&current=temperature_2m,relative_humidity_2m,precipitation,rain,weather_code,wind_speed_10m&hourly=soil_moisture_0_to_1cm,et0_fao_evapotranspiration&forecast_days=1&timezone=auto`;
      const fUrl = `https://flood-api.open-meteo.com/v1/flood?latitude=${loc.lat}&longitude=${loc.lng}&daily=river_discharge,river_discharge_mean,river_discharge_max&forecast_days=7`;
      const vQuery = `[out:json][timeout:10];node["place"~"village|hamlet|town|suburb"](around:20000,${loc.lat},${loc.lng});out 24;`;
      const rQuery = `[out:json][timeout:10];(node["waterway"="dam"](around:40000,${loc.lat},${loc.lng});way["water"="reservoir"](around:40000,${loc.lat},${loc.lng}););out center 14;`;

      const [res, fRes] = await Promise.all([fetch(wUrl), fetch(fUrl).catch(() => null)]);
      if (!res.ok) throw new Error(`Weather API error (${res.status})`);
      const data = await res.json();
      const cur = data.current || {};
      const temperatureC = Number((cur.temperature_2m ?? 28).toFixed(1));
      const humidityPct = Math.round(cur.relative_humidity_2m ?? 50);
      const precipitationMm = Number((cur.precipitation ?? 0).toFixed(2));
      const rainMm = Number((cur.rain ?? 0).toFixed(2));
      const weatherCode = Number(cur.weather_code ?? 0);
      const windKmh = Number((cur.wind_speed_10m ?? 0).toFixed(1));
      const hIdx = Math.min(new Date().getHours(), ((data.hourly && data.hourly.soil_moisture_0_to_1cm) || []).length - 1);
      const soilMoisturePct = Number((((data.hourly && data.hourly.soil_moisture_0_to_1cm && data.hourly.soil_moisture_0_to_1cm[hIdx]) ?? 0.22) * 100).toFixed(1));
      const evapotranspirationMm = Number(((data.hourly && data.hourly.et0_fao_evapotranspiration && data.hourly.et0_fao_evapotranspiration[hIdx]) ?? 0.15).toFixed(2));

      let riverDischargeM3s = 0;
      let riverDischargeMeanM3s = 0;
      let dailyDischargeSeries = [];
      if (fRes && fRes.ok) {
        const fj = await fRes.json();
        const fd = fj.daily;
        if (fd && Array.isArray(fd.time) && fd.time.length) {
          riverDischargeM3s = Number((fd.river_discharge[0] ?? 0).toFixed(2));
          riverDischargeMeanM3s = Number((fd.river_discharge_mean[0] ?? 0).toFixed(2));
          dailyDischargeSeries = fd.time.map((date, i) => ({
            date,
            dischargeM3s: Number((fd.river_discharge[i] ?? 0).toFixed(2)),
            meanM3s: Number((fd.river_discharge_mean[i] ?? 0).toFixed(2)),
            maxM3s: Number((fd.river_discharge_max[i] ?? 0).toFixed(2)),
          }));
        }
      }

      const backgroundRegime = deriveRegimeFromWeather({
        temperatureC,
        humidityPct,
        precipitationMm,
        rainMm,
        weatherCode,
        soilMoisturePct,
        riverDischargeM3s,
        riverDischargeMeanM3s,
      });

      savedWeatherLoc = loc;
      try { localStorage.setItem(WEATHER_LOC_KEY, JSON.stringify(loc)); } catch (_) {}

      liveWeather = {
        locationName: loc.locationName,
        adminRegion: loc.adminRegion || '',
        country: loc.country || 'India',
        lat: loc.lat,
        lng: loc.lng,
        temperatureC,
        humidityPct,
        precipitationMm,
        rainMm,
        windKmh,
        soilMoisturePct,
        evapotranspirationMm,
        riverDischargeM3s,
        dailyDischargeSeries,
        weatherCode,
        conditionLabel: describeWmoCode(weatherCode),
        backgroundRegime,
        fetchedAt: new Date().toISOString(),
      };

      state.forecastSettings.ambientTempC = Math.round(Math.min(45, Math.max(20, temperatureC)));
      state.simulationLevel = backgroundRegime;
      state.simulationActive = backgroundRegime === 'low';
      state.hourlySeries = E.buildHourlySeries(state.simulationActive);
      saveState();
      weatherLoading = false;
      render();

      Promise.all([
        fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(vQuery)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(rQuery)}`).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      ]).then(([vj, rj]) => {
        if (vj && Array.isArray(vj.elements) && vj.elements.length) {
          const seenV = new Set();
          const vList = [];
          vj.elements.forEach((el) => {
            const nm = el.tags && (el.tags['name:en'] || el.tags.name);
            if (!nm || seenV.has(nm.toLowerCase())) return;
            seenV.add(nm.toLowerCase());
            vList.push({ name: nm, type: (el.tags && el.tags.place) || 'village', lat: el.lat, lng: el.lon, distanceKm: haversineKm(loc.lat, loc.lng, el.lat, el.lon) });
          });
          if (vList.length) nearbyVillages = vList.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 18);
        }
        if (rj && Array.isArray(rj.elements)) {
          const seenR = new Set();
          const rList = [];
          rj.elements.forEach((el) => {
            const nm = el.tags && (el.tags['name:en'] || el.tags.name);
            const rLat = el.lat ?? (el.center && el.center.lat);
            const rLng = el.lon ?? (el.center && el.center.lon);
            if (!nm || rLat == null || rLng == null || seenR.has(nm.toLowerCase())) return;
            seenR.add(nm.toLowerCase());
            rList.push({ name: nm, kind: el.tags && el.tags.waterway === 'dam' ? 'dam' : 'reservoir', lat: rLat, lng: rLng, distanceKm: haversineKm(loc.lat, loc.lng, rLat, rLng) });
          });
          nearbyReservoirs = rList.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 10);
        }
        villagesLoading = false;
        if (activeSection === 'map3d' || activeSection === 'wris' || activeSection === 'dashboard') render();
      });
    } catch (err) {
      weatherLoading = false;
      villagesLoading = false;
      weatherError = err && err.message ? err.message : 'Unable to fetch live weather.';
      renderSidebarAndChrome();
    }
  }

  async function geocodeAndFetchWeather(query) {
    const trimmed = (query || '').trim();
    if (!trimmed) return;
    weatherLoading = true;
    weatherError = '';
    renderSidebarAndChrome();
    try {
      const nomUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(trimmed)}&countrycodes=in&format=jsonv2&addressdetails=1&limit=5`;
      const nomRes = await fetch(nomUrl, { headers: { Accept: 'application/json' } }).catch(() => null);
      if (nomRes && nomRes.ok) {
        const rows = await nomRes.json();
        if (Array.isArray(rows) && rows.length > 0) {
          const r = rows[0];
          await fetchWeatherForCoords({
            locationName: r.name || r.display_name.split(',')[0].trim(),
            adminRegion: (r.address && (r.address.state || r.address.state_district)) || 'India',
            country: 'India',
            lat: Number(r.lat),
            lng: Number(r.lon),
          });
          return;
        }
      }
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=1&language=en&format=json`;
      const res = await fetch(geoUrl);
      if (res.ok) {
        const data = await res.json();
        if (data.results && data.results.length > 0) {
          const hit = data.results[0];
          await fetchWeatherForCoords({
            locationName: hit.name,
            adminRegion: hit.admin1 || '',
            country: hit.country || 'India',
            lat: hit.latitude,
            lng: hit.longitude,
          });
          return;
        }
      }
      const localMatch = E.INDIA_WATER_HOTSPOTS.find(
        (h) => h.name.toLowerCase().includes(trimmed.toLowerCase()) || (h.villages || []).some((v) => v.name.toLowerCase().includes(trimmed.toLowerCase()))
      );
      if (localMatch) {
        await fetchWeatherForCoords({ locationName: localMatch.name.split('(')[0].trim(), adminRegion: localMatch.state, country: 'India', lat: localMatch.lat, lng: localMatch.lng });
        return;
      }
      throw new Error(`Location "${trimmed}" not found.`);
    } catch (err) {
      weatherLoading = false;
      weatherError = err && err.message ? err.message : 'Location lookup failed.';
      renderSidebarAndChrome();
    }
  }

  function fmtL(liters, compact = false) {
    const abs = Math.abs(liters);
    const sign = liters < 0 ? '-' : '';
    if (compact) {
      if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(2)} ML`;
      if (abs >= 1e3) return `${sign}${(abs / 1e3).toFixed(1)} kL`;
      return `${sign}${Math.round(abs).toLocaleString('en-IN')} L`;
    }
    return `${sign}${Math.round(abs).toLocaleString('en-IN')} L`;
  }

  function fmtMld(liters) {
    return `${(liters / 1e6).toFixed(2)} MLD`;
  }

  function fmtTime(iso) {
    try {
      return new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
    } catch {
      return '--:--:--';
    }
  }

  function statusPill(status, customLabel) {
    const map = {
      healthy: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      online: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      normal: 'border-sky-200 bg-sky-50 text-sky-700',
      low: 'border-amber-200 bg-amber-50 text-amber-800',
      intermittent: 'border-amber-200 bg-amber-50 text-amber-800',
      critical: 'border-rose-200 bg-rose-50 text-rose-700',
      disconnected: 'border-slate-200 bg-slate-100 text-slate-600',
    };
    const dot = {
      healthy: 'bg-emerald-500',
      online: 'bg-emerald-500',
      normal: 'bg-sky-500',
      low: 'bg-amber-500',
      intermittent: 'bg-amber-500',
      critical: 'bg-rose-500',
      disconnected: 'bg-slate-400',
    };
    const labels = {
      healthy: 'Healthy',
      normal: 'Normal Supply',
      low: 'Low Supply',
      critical: 'Critical',
      online: 'Online',
      intermittent: 'Intermittent',
      disconnected: 'Disconnected',
    };
    return `<span class="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${map[status] || map.normal}"><span class="h-1.5 w-1.5 rounded-full ${dot[status] || dot.normal}"></span>${customLabel || labels[status] || status}</span>`;
  }

  function computeKpis() {
    const totalSuppliedLiters = state.zones.reduce((a, z) => a + z.currentSupplyLiters, 0);
    const totalDemandLiters = state.zones.reduce((a, z) => a + z.currentDemandLiters, 0);
    const totalResAvail = state.reservoirs.reduce((a, r) => a + r.currentLevelLiters, 0);
    const totalResCap = state.reservoirs.reduce((a, r) => a + r.totalCapacityLiters, 0);
    const resPct = totalResCap > 0 ? (totalResAvail / totalResCap) * 100 : 0;
    const avgLoss = state.zones.reduce((a, z) => a + z.distributionLossPct * z.currentSupplyLiters, 0) / Math.max(1, totalSuppliedLiters);
    const efficiencyPct = Math.max(0, 100 - avgLoss);
    const diags = E.evaluateAnomalies(state);
    const unackAlerts = state.alerts.filter((a) => !a.acknowledged).length;
    const abnormalCount = Math.max(
      diags.filter((d) => d.severity === 'critical' || d.severity === 'warning').length,
      state.alerts.filter((a) => !a.acknowledged && a.severity !== 'info').length
    );
    return { totalSuppliedLiters, totalDemandLiters, totalResAvail, totalResCap, resPct, efficiencyPct, abnormalCount, unackAlerts, diags };
  }

  function destroyCharts() {
    activeCharts.forEach((c) => c.destroy());
    activeCharts = [];
    if (cleanupThree3D) {
      cleanupThree3D();
      cleanupThree3D = null;
    }
  }

  function renderSidebarAndChrome() {
    const kpis = computeKpis();
    const groups = ['Operations', 'Intelligence', 'Infrastructure', 'Governance'];
    const navEl = document.getElementById('sidebarNav');
    navEl.innerHTML = groups
      .map((grp) => {
        const items = NAV_ITEMS.filter((n) => n.group === grp);
        return `<div>
          <div class="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-sky-300/60">${grp}</div>
          <div class="space-y-0.5">
            ${items
              .map((item) => {
                const active = item.id === activeSection;
                let badge = '';
                if (item.id === 'anomalies' && kpis.abnormalCount > 0) {
                  badge = `<span class="rounded-full px-1.5 py-0.5 font-mono-data text-[11px] font-semibold ${state.simulationActive ? 'bg-rose-500 text-white' : 'bg-sky-400/20 text-sky-200'}">${kpis.abnormalCount}</span>`;
                } else if (item.id === 'alerts' && kpis.unackAlerts > 0) {
                  badge = `<span class="rounded-full px-1.5 py-0.5 font-mono-data text-[11px] font-semibold ${state.simulationActive ? 'bg-rose-500 text-white' : 'bg-sky-400/20 text-sky-200'}">${kpis.unackAlerts}</span>`;
                }
                return `<button onclick="navigateTo('${item.id}')" class="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-[13px] font-medium transition ${
                  active ? 'border border-cyan-400/30 bg-gradient-to-r from-sky-500/25 to-cyan-500/15 text-white' : 'text-slate-300 hover:bg-white/6 hover:text-white'
                }">
                  <span class="flex items-center gap-2.5"><i data-lucide="${item.icon}" class="h-4 w-4 ${active ? 'text-cyan-300' : 'text-slate-400'}"></i><span>${tr(item.key)}</span></span>
                  ${badge}
                </button>`;
              })
              .join('')}
          </div>
        </div>`;
      })
      .join('');

    const currentItem = NAV_ITEMS.find((n) => n.id === activeSection) || NAV_ITEMS[0];
    document.getElementById('pageTitle').textContent = tr(currentItem.key);
    const subEl = document.getElementById('hdrSubtitle');
    if (subEl) subEl.textContent = tr('hdr.subtitle');
    const langSel = document.getElementById('languageSelect');
    if (langSel) {
      if (langSel.options.length === 0) {
        langSel.innerHTML = I18N.INDIAN_LANGUAGES.map((l) => `<option value="${l.code}">${l.nativeName} (${l.englishName})</option>`).join('');
      }
      langSel.value = currentLang;
    }
    document.getElementById('streamTickTime').textContent = fmtTime(state.lastTickAt);
    document.getElementById('streamDot').className = `h-2 w-2 rounded-full ${state.liveTelemetryRunning ? 'animate-pulse bg-emerald-400' : 'bg-amber-400'}`;
    document.getElementById('streamLabel').textContent = state.liveTelemetryRunning ? 'Demo Stream Active' : 'Stream Paused';

    const toggleBtn = document.getElementById('toggleTelemetryBtn');
    toggleBtn.innerHTML = state.liveTelemetryRunning
      ? `<i data-lucide="pause" class="h-3.5 w-3.5 text-sky-600"></i><span class="hidden sm:inline">Pause Live Feed</span>`
      : `<i data-lucide="play" class="h-3.5 w-3.5 text-emerald-600"></i><span class="hidden sm:inline">Resume Live Feed</span>`;

    const lvl = state.simulationLevel || 'moderate';
    const envBadge = document.getElementById('simEnvBadge');
    if (envBadge) {
      envBadge.textContent = liveWeather
        ? `${liveWeather.locationName} • ${liveWeather.temperatureC}°C • ${liveWeather.conditionLabel}`
        : weatherLoading
        ? 'Syncing live weather...'
        : 'Live Weather Sync';
      envBadge.className = `inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
        lvl === 'high'
          ? 'border-cyan-300 bg-cyan-50 text-cyan-900'
          : lvl === 'low'
          ? 'border-amber-300 bg-amber-50 text-amber-900'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`;
    }
    const errPill = document.getElementById('weatherErrorPill');
    if (errPill) {
      errPill.textContent = weatherError || '';
      errPill.classList.toggle('hidden', !weatherError);
      errPill.classList.toggle('inline-flex', Boolean(weatherError));
    }
    const hdrInp = document.getElementById('weatherLocationInput');
    if (hdrInp && liveWeather && document.activeElement !== hdrInp) {
      hdrInp.value = liveWeather.locationName;
    }
    syncBackdrop(lvl, liveWeather);

    const badgeEl = document.getElementById('headerAlertBadge');
    if (kpis.unackAlerts > 0) {
      badgeEl.textContent = kpis.unackAlerts;
      badgeEl.classList.remove('hidden');
      badgeEl.classList.add('flex');
    } else {
      badgeEl.classList.add('hidden');
      badgeEl.classList.remove('flex');
    }
  }

  function render() {
    destroyCharts();
    renderSidebarAndChrome();

    const main = document.getElementById('appMain');
    switch (activeSection) {
      case 'dashboard': renderDashboard(main); break;
      case 'flow': renderFlowPage(main); break;
      case 'map3d': renderMap3DPage(main); break;
      case 'wris': renderWrisPage(main); break;
      case 'forecast': renderForecastPage(main); break;
      case 'allocation': renderAllocationPage(main); break;
      case 'anomalies': renderAnomaliesPage(main); break;
      case 'reservoirs': renderReservoirsPage(main); break;
      case 'consumers': renderConsumersPage(main); break;
      case 'alerts': renderAlertsPage(main); break;
      case 'reports': renderReportsPage(main); break;
      case 'admin': renderAdminPage(main); break;
    }
    if (window.lucide) window.lucide.createIcons();
  }

  // ---------------- 1. DASHBOARD ----------------
  function renderDashboard(main) {
    const kpis = computeKpis();
    const delta = kpis.totalSuppliedLiters - kpis.totalDemandLiters;

    main.innerHTML = `
      <div class="space-y-6 fade-in-panel">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          <div class="glass-panel rounded-2xl p-4">
            <div class="flex items-start justify-between"><span class="text-xs font-medium text-slate-500">Total Water Supplied</span><div class="rounded-lg bg-sky-50 p-2 text-sky-600"><i data-lucide="droplet" class="h-4 w-4"></i></div></div>
            <div class="mt-2 font-display text-2xl font-bold tabular-nums">${fmtL(kpis.totalSuppliedLiters)}</div>
            <div class="mt-1 flex justify-between text-xs text-slate-500"><span class="font-mono-data">${fmtMld(kpis.totalSuppliedLiters)}</span><span class="font-medium text-sky-700">Daily rate</span></div>
          </div>
          <div class="glass-panel rounded-2xl p-4">
            <div class="flex items-start justify-between"><span class="text-xs font-medium text-slate-500">Total Consumer Demand</span><div class="rounded-lg bg-cyan-50 p-2 text-cyan-700"><i data-lucide="trending-up" class="h-4 w-4"></i></div></div>
            <div class="mt-2 font-display text-2xl font-bold tabular-nums">${fmtL(kpis.totalDemandLiters)}</div>
            <div class="mt-1 flex justify-between text-xs"><span class="font-mono-data text-slate-500">${fmtMld(kpis.totalDemandLiters)}</span><span class="${delta >= 0 ? 'font-medium text-emerald-700' : 'font-semibold text-rose-600'}">${delta >= 0 ? 'Surplus' : 'Deficit'} ${fmtL(Math.abs(delta), true)}</span></div>
          </div>
          <div class="glass-panel rounded-2xl p-4">
            <div class="flex items-start justify-between"><span class="text-xs font-medium text-slate-500">Reservoir Water Available</span><div class="rounded-lg bg-blue-50 p-2 text-blue-700"><i data-lucide="database" class="h-4 w-4"></i></div></div>
            <div class="mt-2 font-display text-2xl font-bold tabular-nums">${fmtL(kpis.totalResAvail, true)}</div>
            <div class="mt-1 flex justify-between text-xs"><span class="text-slate-500">of ${fmtL(kpis.totalResCap, true)}</span><span class="${kpis.resPct < state.thresholds.lowReservoirPct ? 'font-semibold text-rose-600' : 'font-medium text-sky-700'}">${kpis.resPct.toFixed(1)}% full</span></div>
          </div>
          <div class="glass-panel rounded-2xl p-4">
            <div class="flex items-start justify-between"><span class="text-xs font-medium text-slate-500">Distribution Efficiency</span><div class="rounded-lg bg-emerald-50 p-2 text-emerald-700"><i data-lucide="gauge" class="h-4 w-4"></i></div></div>
            <div class="mt-2 font-display text-2xl font-bold tabular-nums">${kpis.efficiencyPct.toFixed(1)}%</div>
            <div class="mt-1 flex justify-between text-xs text-slate-500"><span>NRW Loss: ${(100 - kpis.efficiencyPct).toFixed(1)}%</span><span class="font-medium text-emerald-700">Metered ratio</span></div>
          </div>
          <div class="glass-panel rounded-2xl p-4">
            <div class="flex items-start justify-between"><span class="text-xs font-medium text-slate-500">Monitored Supply Zones</span><div class="rounded-lg bg-slate-100 p-2 text-[#0B1D39]"><i data-lucide="map-pin" class="h-4 w-4"></i></div></div>
            <div class="mt-2 font-display text-2xl font-bold">${state.zones.length}</div>
            <div class="mt-1 flex justify-between text-xs"><span class="text-slate-500">${state.sensors.length} IoT meters</span><button onclick="navigateTo('map3d')" class="font-medium text-sky-700 hover:underline">Open 3D map</button></div>
          </div>
          <div class="glass-panel rounded-2xl p-4">
            <div class="flex items-start justify-between"><span class="text-xs font-medium text-slate-500">Abnormal-Flow Alerts</span><div class="rounded-lg p-2 ${kpis.abnormalCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'}"><i data-lucide="alert-octagon" class="h-4 w-4"></i></div></div>
            <div class="mt-2 font-display text-2xl font-bold">${kpis.abnormalCount}</div>
            <div class="mt-1 flex justify-between text-xs"><span class="text-slate-500">Rule-based audit</span><button onclick="navigateTo('anomalies')" class="font-medium text-sky-700 hover:underline">Inspect</button></div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div class="glass-panel rounded-2xl p-5 xl:col-span-7">
            <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 class="font-display text-base font-bold">Water Supply vs Consumer Demand (24h Cycle)</h2>
                <p class="text-xs text-slate-500">Hourly municipal flow balance across supply headers (kL/hr)</p>
              </div>
              <span class="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-800">${liveWeather ? `Live condition: ${liveWeather.conditionLabel}` : 'Synced'}</span>
            </div>
            <div class="h-72"><canvas id="dashSupplyDemandChart"></canvas></div>
          </div>

          <div class="glass-panel rounded-2xl p-5 xl:col-span-5">
            <div class="mb-4 flex items-center justify-between">
              <div>
                <h2 class="font-display text-base font-bold">Reservoir Storage Capacity</h2>
                <p class="text-xs text-slate-500">Remaining percentage across 4 municipal storage nodes</p>
              </div>
              <button onclick="navigateTo('reservoirs')" class="text-xs font-semibold text-sky-700 hover:underline">Details →</button>
            </div>
            <div class="h-72"><canvas id="dashReservoirChart"></canvas></div>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div class="glass-panel rounded-2xl p-5 xl:col-span-4">
            <h2 class="font-display text-base font-bold">Daily Water Consumption (10-Day)</h2>
            <p class="mb-4 text-xs text-slate-500">Measured historical daily demand vs supply (ML)</p>
            <div class="h-64"><canvas id="dashDailyChart"></canvas></div>
          </div>
          <div class="glass-panel rounded-2xl p-5 xl:col-span-4">
            <div class="mb-4 flex items-center justify-between">
              <div>
                <h2 class="font-display text-base font-bold">Supply Zone Performance</h2>
                <p class="text-xs text-slate-500">Current supply vs demand (ML/day)</p>
              </div>
              <button onclick="navigateTo('allocation')" class="text-xs font-semibold text-sky-700 hover:underline">Allocate →</button>
            </div>
            <div class="h-64"><canvas id="dashZoneChart"></canvas></div>
          </div>
          <div class="glass-panel flex flex-col justify-between rounded-2xl p-5 xl:col-span-4">
            <div>
              <div class="mb-3 flex items-center justify-between">
                <div>
                  <h2 class="font-display text-base font-bold">Recent Alerts &amp; Notifications</h2>
                  <p class="text-xs text-slate-500">Explainable anomaly &amp; threshold events</p>
                </div>
                <button onclick="navigateTo('alerts')" class="text-xs font-semibold text-sky-700 hover:underline">All alerts →</button>
              </div>
              <div class="space-y-2.5">
                ${state.alerts.slice(0, 4).map((a) => `
                  <div class="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                    <div class="flex items-start justify-between gap-2">
                      <div class="min-w-0">
                        <div class="flex items-center gap-2">
                          <span class="h-2 w-2 shrink-0 rounded-full ${a.severity === 'critical' ? 'bg-rose-500' : a.severity === 'warning' ? 'bg-amber-500' : 'bg-sky-500'}"></span>
                          <p class="truncate text-xs font-semibold">${a.title}</p>
                        </div>
                        <p class="mt-1 line-clamp-2 text-[11px] text-slate-600">${a.message}</p>
                      </div>
                      ${!a.acknowledged ? `<button onclick="ackAlert('${a.id}')" class="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium hover:border-sky-300">Ack</button>` : `<span class="text-[11px] font-medium text-emerald-600">Done</span>`}
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
            <div class="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs text-slate-500">
              <span>${state.zones.filter((z) => z.status === 'healthy' || z.status === 'normal').length}/${state.zones.length} zones nominal</span>
              ${statusPill(state.simulationActive ? 'critical' : 'healthy', state.simulationActive ? 'Stress Mode' : 'Balanced')}
            </div>
          </div>
        </div>
      </div>
    `;

    activeCharts.push(
      new Chart(document.getElementById('dashSupplyDemandChart'), {
        type: 'line',
        data: {
          labels: state.hourlySeries.map((p) => p.hour),
          datasets: [
            { label: 'Water Supplied (kL)', data: state.hourlySeries.map((p) => Math.round(p.supplyLiters / 1000)), borderColor: '#0284C7', backgroundColor: 'rgba(2,132,199,0.16)', fill: true, tension: 0.35 },
            { label: 'Consumer Demand (kL)', data: state.hourlySeries.map((p) => Math.round(p.demandLiters / 1000)), borderColor: state.simulationActive ? '#E11D48' : '#0B1D39', borderDash: state.simulationActive ? [5, 4] : [], backgroundColor: 'rgba(6,182,212,0.1)', fill: true, tension: 0.35 },
          ],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
      }),
      new Chart(document.getElementById('dashReservoirChart'), {
        type: 'bar',
        data: {
          labels: state.reservoirs.map((r) => r.shortName),
          datasets: [{
            label: 'Remaining %',
            data: state.reservoirs.map((r) => Number(((r.currentLevelLiters / r.totalCapacityLiters) * 100).toFixed(1))),
            backgroundColor: state.reservoirs.map((r) => {
              const p = (r.currentLevelLiters / r.totalCapacityLiters) * 100;
              return p < state.thresholds.lowReservoirPct ? '#E11D48' : p < 60 ? '#F59E0B' : '#0284C7';
            }),
            borderRadius: 6,
          }],
        },
        options: { indexAxis: 'y', responsive: true, maintainAspectRatio: false, scales: { x: { min: 0, max: 100 } }, plugins: { legend: { display: false } } },
      }),
      new Chart(document.getElementById('dashDailyChart'), {
        type: 'bar',
        data: {
          labels: state.historicalDays.slice(-8).map((d) => d.dayLabel),
          datasets: [
            { label: 'Supplied (ML)', data: state.historicalDays.slice(-8).map((d) => Number((d.suppliedLiters / 1e6).toFixed(2))), backgroundColor: '#0B1D39', borderRadius: 4 },
            { label: 'Demand (ML)', data: state.historicalDays.slice(-8).map((d) => Number((d.demandLiters / 1e6).toFixed(2))), backgroundColor: '#06B6D4', borderRadius: 4 },
          ],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
      }),
      new Chart(document.getElementById('dashZoneChart'), {
        type: 'bar',
        data: {
          labels: state.zones.map((z) => z.code),
          datasets: [
            { label: 'Supply (ML)', data: state.zones.map((z) => Number((z.currentSupplyLiters / 1e6).toFixed(2))), backgroundColor: '#0284C7', borderRadius: 4 },
            { label: 'Demand (ML)', data: state.zones.map((z) => Number((z.currentDemandLiters / 1e6).toFixed(2))), backgroundColor: '#0F172A', borderRadius: 4 },
          ],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
      })
    );
  }

  // ---------------- 2. LIVE FLOW MONITORING ----------------
  function renderFlowPage(main) {
    const filtered = state.sensors.filter((s) => {
      if (flowFilters.zone !== 'ALL' && s.zoneId !== flowFilters.zone) return false;
      if (flowFilters.status !== 'ALL' && s.connectionStatus !== flowFilters.status) return false;
      if (flowFilters.search && !(s.sensorId.toLowerCase().includes(flowFilters.search.toLowerCase()) || s.label.toLowerCase().includes(flowFilters.search.toLowerCase()))) return false;
      return true;
    });
    const totalFlow = state.sensors.reduce((a, s) => a + s.flowRateLpm, 0);

    main.innerHTML = `
      <div class="space-y-6 fade-in-panel">
        <div class="glass-panel rounded-2xl p-5">
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="font-display text-lg font-bold">Live Municipal Flow Meter Telemetry</h2>
                <span class="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-800">DEMO DATA — SIMULATED SENSORS</span>
              </div>
              <p class="mt-1 text-xs text-slate-600">Real-time simulated ultrasonic flow telemetry structured with a decoupled adapter ready for physical MQTT / LoRaWAN SCADA meters.</p>
            </div>
            <div class="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-right">
              <div class="text-[11px] text-slate-500">Aggregate Live Flow</div>
              <div class="font-mono-data text-base font-bold text-[#0284C7]">${Math.round(totalFlow).toLocaleString('en-IN')} L/min</div>
            </div>
          </div>
          <div class="mt-4 h-44"><canvas id="flowStreamChart"></canvas></div>
        </div>

        <div class="glass-panel rounded-2xl p-4">
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input type="text" value="${flowFilters.search}" oninput="setFlowFilter('search', this.value)" placeholder="Search sensor ID or label..." class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-400" />
            <select onchange="setFlowFilter('zone', this.value)" class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-400">
              <option value="ALL">All Supply Zones</option>
              ${state.zones.map((z) => `<option value="${z.id}" ${flowFilters.zone === z.id ? 'selected' : ''}>${z.name}</option>`).join('')}
            </select>
            <select onchange="setFlowFilter('status', this.value)" class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-400">
              <option value="ALL">All Connection States</option>
              <option value="online" ${flowFilters.status === 'online' ? 'selected' : ''}>Online Only</option>
              <option value="intermittent" ${flowFilters.status === 'intermittent' ? 'selected' : ''}>Intermittent</option>
              <option value="disconnected" ${flowFilters.status === 'disconnected' ? 'selected' : ''}>Disconnected</option>
            </select>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          ${filtered.map((s) => {
            const dev = s.baselineFlowLpm > 0 ? ((s.flowRateLpm - s.baselineFlowLpm) / s.baselineFlowLpm) * 100 : 0;
            const barPct = Math.min(100, Math.max(0, (s.flowRateLpm / Math.max(1, s.baselineFlowLpm * 1.4)) * 100));
            return `<div class="glass-panel rounded-2xl p-4">
              <div class="flex items-start justify-between gap-2">
                <div>
                  <div class="flex items-center gap-2"><span class="font-mono-data text-xs font-bold text-[#0284C7]">${s.sensorId}</span><span class="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">DEMO DATA</span></div>
                  <h3 class="mt-1 font-display text-sm font-bold">${s.label}</h3>
                  <p class="text-xs text-slate-500">${s.zoneName}</p>
                </div>
                ${statusPill(s.connectionStatus)}
              </div>
              <div class="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-200/70 bg-white/80 p-3">
                <div><div class="text-[10px] text-slate-500">Flow Rate</div><div class="font-mono-data text-sm font-bold">${Math.round(s.flowRateLpm)} L/m</div></div>
                <div><div class="text-[10px] text-slate-500">Pressure</div><div class="font-mono-data text-sm font-bold ${s.pressureBar > 0 && s.pressureBar < 2.7 ? 'text-rose-600' : ''}">${s.pressureBar.toFixed(2)} bar</div></div>
                <div><div class="text-[10px] text-slate-500">Total Supplied</div><div class="font-mono-data text-sm font-bold">${fmtL(s.totalSuppliedLiters, true)}</div></div>
              </div>
              <div class="mt-3">
                <div class="mb-1 flex justify-between text-[11px]">
                  <span class="text-slate-500">Baseline: ${s.baselineFlowLpm} L/min</span>
                  <span class="font-mono-data font-semibold">${s.connectionStatus === 'disconnected' ? 'Offline' : `${dev >= 0 ? '+' : ''}${dev.toFixed(1)}%`}</span>
                </div>
                <div class="h-2 w-full overflow-hidden rounded-full bg-slate-200/80"><div class="h-full rounded-full ${s.connectionStatus === 'disconnected' ? 'bg-slate-400' : Math.abs(dev) > 20 ? 'bg-rose-500' : 'bg-gradient-to-r from-sky-500 to-cyan-400'}" style="width:${barPct}%"></div></div>
              </div>
              <div class="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-2.5 text-[11px] text-slate-500">
                <span class="font-mono-data">Updated ${fmtTime(s.lastUpdated)}</span>
                <button onclick="toggleSensor('${s.sensorId}')" class="rounded-lg border border-slate-200 bg-white px-2 py-1 font-medium text-slate-700 hover:border-sky-300">${s.connectionStatus === 'disconnected' ? 'Reconnect' : 'Test Drop'}</button>
              </div>
            </div>`;
          }).join('')}
        </div>
      </div>
    `;

    activeCharts.push(
      new Chart(document.getElementById('flowStreamChart'), {
        type: 'line',
        data: {
          labels: liveHistory.map((p) => p.time),
          datasets: [{ label: 'Total Flow (L/min)', data: liveHistory.map((p) => p.total), borderColor: '#0284C7', backgroundColor: 'rgba(6,182,212,0.18)', fill: true, tension: 0.3 }],
        },
        options: { animation: false, responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
      })
    );
  }

  // ---------------- 3D INDIAN WATER ATLAS & GOOGLE MAPS 3D ----------------
  const ZONE_HEX = { healthy: 0x10b981, normal: 0x0ea5e9, low: 0xf97316, critical: 0xf43f5e };

  function indiaToXZ(lng, lat) {
    return [(lng - 79.0) * 1.15, -(lat - 22.2) * 1.22];
  }

  function butiboriToXZ(lat, lng) {
    return [(lng - 78.997) * 520, -(lat - 20.922) * 560];
  }

  function createLabelSprite(THREE, text, primary, darkTheme) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const fontSize = primary ? 28 : 23;
    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
    const w = Math.ceil(ctx.measureText(text).width + 36);
    const h = primary ? 46 : 38;
    canvas.width = w * 2;
    canvas.height = h * 2;
    ctx.scale(2, 2);

    ctx.beginPath();
    ctx.roundRect(1, 1, w - 2, h - 2, 10);
    if (primary) {
      ctx.fillStyle = 'rgba(2, 132, 199, 0.94)';
      ctx.strokeStyle = 'rgba(186, 230, 253, 0.95)';
    } else if (darkTheme) {
      ctx.fillStyle = 'rgba(7, 22, 44, 0.88)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
    } else {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = 'rgba(11, 29, 57, 0.35)';
    }
    ctx.lineWidth = 1.5;
    ctx.fill();
    ctx.stroke();

    ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = primary || darkTheme ? '#f8fafc' : '#0b1d39';
    ctx.fillText(text, w / 2, h / 2 + 1);

    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sprite.scale.set(w * 0.022, h * 0.022, 1);
    sprite.renderOrder = 20;
    return sprite;
  }

  function createStateLabelSprite(THREE, text, darkTheme) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.font = '700 20px Inter, system-ui, sans-serif';
    const label = text.toUpperCase();
    const w = Math.ceil(ctx.measureText(label).width + 16);
    const h = 28;
    canvas.width = w * 2;
    canvas.height = h * 2;
    ctx.scale(2, 2);
    ctx.font = '700 20px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = darkTheme ? 'rgba(7, 18, 36, 0.88)' : 'rgba(255, 255, 255, 0.9)';
    ctx.strokeText(label, w / 2, h / 2);
    ctx.fillStyle = darkTheme ? 'rgba(186, 230, 253, 0.88)' : 'rgba(11, 29, 57, 0.82)';
    ctx.fillText(label, w / 2, h / 2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    sprite.scale.set(w * 0.017, h * 0.017, 1);
    sprite.renderOrder = 12;
    return sprite;
  }

  function build3DInspectorHtml() {
    const weatherCardHtml = liveWeather
      ? `<div class="mb-4 rounded-xl border p-3.5 text-xs ${
          liveWeather.backgroundRegime === 'high'
            ? 'border-cyan-200 bg-cyan-50/75 text-cyan-950'
            : liveWeather.backgroundRegime === 'low'
            ? 'border-amber-200 bg-amber-50/80 text-amber-950'
            : 'border-emerald-200 bg-emerald-50/75 text-emerald-950'
        }">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="text-[10px] font-bold uppercase tracking-wider opacity-75">Pinned Real-Time Location Weather</div>
              <div class="mt-0.5 font-display text-sm font-bold text-[#0B1D39]">${liveWeather.locationName}${liveWeather.adminRegion ? `, ${liveWeather.adminRegion}` : ''}</div>
              <div class="font-mono-data text-[10px] text-slate-600">${liveWeather.lat.toFixed(3)}°N, ${liveWeather.lng.toFixed(3)}°E • ${liveWeather.conditionLabel}</div>
            </div>
            <span class="rounded-full bg-white/90 px-2 py-0.5 font-mono-data text-xs font-bold text-[#0B1D39] shadow-2xs">${liveWeather.temperatureC}°C</span>
          </div>
          <div class="mt-2.5 grid grid-cols-3 gap-2 text-[11px]">
            <div class="rounded-lg bg-white/80 px-2 py-1.5"><div class="text-[10px] text-slate-500">Rain</div><div class="font-mono-data font-bold text-[#0B1D39]">${liveWeather.rainMm} mm</div></div>
            <div class="rounded-lg bg-white/80 px-2 py-1.5"><div class="text-[10px] text-slate-500">River Flow</div><div class="font-mono-data font-bold text-[#0284C7]">${liveWeather.riverDischargeM3s} m³/s</div></div>
            <div class="rounded-lg bg-white/80 px-2 py-1.5"><div class="text-[10px] text-slate-500">Soil Moist.</div><div class="font-mono-data font-bold text-[#0B1D39]">${liveWeather.soilMoisturePct}%</div></div>
          </div>
        </div>`
      : '';

    const vList = nearbyVillages.length ? nearbyVillages : (map3dSelectedHotspot.villages || []).map((v) => ({ ...v, distanceKm: 0 }));
    const villagesCardHtml = `
      <div class="mb-4 rounded-xl border border-slate-200 bg-slate-50/75 p-3 text-xs">
        <div class="flex items-center justify-between"><span class="font-semibold text-[#0B1D39]">${tr('map.villagesTitle')}</span><span class="font-mono-data text-[10px] text-emerald-700">${villagesLoading ? 'Scanning OSM...' : `${vList.length} villages • ${nearbyReservoirs.length} dams`}</span></div>
        <div class="mt-2 flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
          ${vList.map((v) => `<button onclick="selectVillageCoord('${v.name.replace(/'/g, '')}', ${v.lat}, ${v.lng})" class="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-medium text-emerald-950 hover:bg-emerald-50">${v.name}${v.distanceKm ? `<span class="font-mono-data text-[9px] text-emerald-700">${v.distanceKm}km</span>` : ''}</button>`).join('')}
        </div>
        ${nearbyReservoirs.length ? `<div class="mt-2 border-t border-slate-200 pt-1.5 text-[11px] text-slate-600"><strong>Nearby Dams:</strong> ${nearbyReservoirs.slice(0, 4).map((r) => `${r.name} (${r.distanceKm}km)`).join(', ')}</div>` : ''}
      </div>`;

    if (map3dScope === 'india') {
      const h = map3dSelectedHotspot;
      return `
        <div class="space-y-4">
          ${weatherCardHtml}
          ${villagesCardHtml}
          <div class="border-b border-slate-200/80 pb-3">
            <div class="flex items-center justify-between"><span class="font-mono-data text-xs font-bold text-sky-700">INDIA ATLAS • ${map3dSelectedStateName.toUpperCase()}</span><span class="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-medium text-sky-800">DEMO CONTEXT</span></div>
            <h2 class="mt-1 font-display text-lg font-bold">${h.name}</h2>
            <p class="text-xs text-slate-500">${h.state} • ${h.lat.toFixed(3)}°N, ${h.lng.toFixed(3)}°E</p>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-3"><div class="text-[11px] text-slate-500">Water Stress Index</div><div class="mt-1 font-display text-2xl font-bold ${h.stressIndex >= 85 ? 'text-rose-600' : 'text-[#0284C7]'}">${h.stressIndex} / 100</div></div>
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-3"><div class="text-[11px] text-slate-500">Est. Municipal Demand</div><div class="mt-1 font-display text-xl font-bold">${h.demandMld} MLD</div></div>
          </div>
          <div class="rounded-xl border border-sky-200 bg-sky-50/70 p-3 text-xs text-slate-700"><strong>Regional Profile:</strong> ${h.summary}</div>
          <button onclick="set3DScope('butibori')" class="w-full rounded-xl bg-gradient-to-r from-[#0B1D39] to-[#0284C7] px-4 py-2.5 text-xs font-semibold text-white">Fly Into Butibori 3D Grid →</button>
        </div>
        <div class="mt-4 flex gap-2 border-t border-slate-200 pt-3">
          <button onclick="navigateTo('allocation')" class="flex-1 rounded-xl bg-[#0B1D39] px-3 py-2 text-xs font-semibold text-white">Adjust Allocation →</button>
          <button onclick="set3DScope('butibori')" class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">Butibori</button>
        </div>
      `;
    }

    const z = state.zones.find((item) => item.id === map3dSelectedZoneId) || state.zones[0];
    const zSensors = state.sensors.filter((s) => s.zoneId === z.id);
    const gap = z.currentSupplyLiters - z.currentDemandLiters;
    return `
      <div class="space-y-4">
        ${weatherCardHtml}
        <div class="flex items-start justify-between gap-2 border-b border-slate-200/80 pb-3">
          <div>
            <span class="font-mono-data text-xs font-bold text-sky-700">${z.code} • ${z.wardRange}</span>
            <h2 class="mt-1 font-display text-base font-bold">${z.name}</h2>
            <p class="text-xs text-slate-500">${z.dominantCategory} • Pop: ${z.population.toLocaleString('en-IN')}</p>
          </div>
          ${statusPill(z.status)}
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-3"><div class="text-[11px] text-slate-500">Current Supply</div><div class="mt-1 font-mono-data text-base font-bold text-[#0284C7]">${fmtL(z.currentSupplyLiters, true)}</div></div>
          <div class="rounded-xl border border-slate-200 bg-slate-50 p-3"><div class="text-[11px] text-slate-500">Estimated Demand</div><div class="mt-1 font-mono-data text-base font-bold">${fmtL(z.currentDemandLiters, true)}</div></div>
        </div>
        <div class="rounded-xl border p-3 ${gap >= 0 ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900' : 'border-rose-200 bg-rose-50/80 text-rose-900'}">
          <div class="flex justify-between text-xs font-semibold"><span>Supply-Demand Gap</span><span class="font-mono-data text-sm">${gap >= 0 ? '+' : '-'}${fmtL(Math.abs(gap), true)}</span></div>
        </div>
        <div>
          <h3 class="mb-2 text-xs font-bold">Zone Flow Sensors (${zSensors.length})</h3>
          <div class="space-y-2">${zSensors.map((s) => `<div class="rounded-xl border border-slate-200 bg-white p-3 text-xs"><div class="flex justify-between"><span class="font-mono-data font-bold text-sky-700">${s.sensorId}</span>${statusPill(s.connectionStatus)}</div><div class="mt-0.5 font-medium">${s.label}</div><div class="mt-1 flex justify-between font-mono-data text-[11px] text-slate-600"><span>${s.flowRateLpm} L/min</span><span>${s.pressureBar} bar</span></div></div>`).join('')}</div>
        </div>
      </div>
      <div class="mt-4 flex gap-2 border-t border-slate-200 pt-3">
        <button onclick="navigateTo('allocation')" class="flex-1 rounded-xl bg-[#0B1D39] px-3 py-2 text-xs font-semibold text-white">Adjust Allocation →</button>
        <button onclick="set3DScope('india')" class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700">India Atlas</button>
      </div>
    `;
  }

  function mountThree3DScene(container) {
    if (!window.THREE_3D || !container) return;
    const { THREE, OrbitControls } = window.THREE_3D;
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 540;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(map3dTheme === 'dark' ? 0x071224 : 0xe9f2fb);
    scene.fog = new THREE.FogExp2(map3dTheme === 'dark' ? 0x071224 : 0xe9f2fb, 0.0085);

    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 400);
    camera.position.set(...map3dSavedCam.pos);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...map3dSavedCam.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.autoRotate = map3dAutoRotate;
    controls.autoRotateSpeed = 3.0;
    controls.minPolarAngle = 0.05;
    controls.maxPolarAngle = Math.PI * 0.94;
    controls.minDistance = 12;
    controls.maxDistance = 68;
    map3dControlsRef = controls;

    scene.add(new THREE.AmbientLight(0xdbeafe, map3dTheme === 'dark' ? 0.78 : 1.05));
    const dir = new THREE.DirectionalLight(0xffffff, 1.35);
    dir.position.set(22, 38, 18);
    scene.add(dir);
    const under = new THREE.DirectionalLight(0x38bdf8, 0.45);
    under.position.set(-12, -25, -14);
    scene.add(under);
    const rim = new THREE.PointLight(0x06b6d4, 1.1, 90);
    rim.position.set(-18, 12, -14);
    scene.add(rim);

    const grid = new THREE.GridHelper(70, 36, map3dTheme === 'dark' ? 0x1e3a5f : 0x94a3b8, map3dTheme === 'dark' ? 0x0f2542 : 0xcbd5e1);
    grid.position.y = -0.15;
    scene.add(grid);

    const clickables = [];
    const flowParticles = [];
    const pulseRings = [];

    if (map3dScope === 'india') {
      const statesGeo = window.INDIA_STATES_GEO || [];
      const skipLabels = new Set(['Dadra and Nagar Haveli', 'Daman and Diu', 'Puducherry', 'Delhi', 'Chandigarh', 'Andaman and Nicobar']);
      const darkPal = [0x143159, 0x183966, 0x1b4070, 0x132c4f];
      const lightPal = [0x3b82f6, 0x2563eb, 0x0284c7, 0x60a5fa];

      statesGeo.forEach((st, sIdx) => {
        const isSel = st.name === map3dSelectedStateName;
        const isMH = st.name === 'Maharashtra';
        const isHim = st.name === 'Jammu and Kashmir' || st.name === 'Himachal Pradesh' || st.name === 'Uttarakhand' || st.name === 'Arunachal Pradesh' || st.name === 'Sikkim';
        const depth = isSel ? 1.72 : isHim ? 1.65 : isMH ? 1.48 : 1.2 + (sIdx % 3) * 0.08;
        const col = isSel ? 0x0284c7 : isMH ? (map3dTheme === 'dark' ? 0x0e4f7a : 0x0ea5e9) : (map3dTheme === 'dark' ? darkPal[sIdx % darkPal.length] : lightPal[sIdx % lightPal.length]);

        st.rings.forEach((ring) => {
          if (ring.length < 4) return;
          const shape = new THREE.Shape();
          ring.forEach(([lng, lat], idx) => {
            const [x, z] = indiaToXZ(lng, lat);
            if (idx === 0) shape.moveTo(x, -z);
            else shape.lineTo(x, -z);
          });
          shape.closePath();
          const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.04, bevelSegments: 2 });
          geo.rotateX(-Math.PI / 2);
          const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col, emissive: isSel ? 0x0284c7 : isMH ? 0x0369a1 : 0x000000, emissiveIntensity: isSel ? 0.35 : isMH ? 0.16 : 0, roughness: 0.52, metalness: 0.16, transparent: true, opacity: map3dOpacity / 100 }));
          mesh.userData = { kind: 'state', stateName: st.name };
          scene.add(mesh);
          clickables.push(mesh);

          const bPts = ring.map(([lng, lat]) => {
            const [x, z] = indiaToXZ(lng, lat);
            return new THREE.Vector3(x, depth + 0.11, z);
          });
          bPts.push(bPts[0].clone());
          scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(bPts), new THREE.LineBasicMaterial({ color: isSel ? 0xffffff : map3dTheme === 'dark' ? 0x7dd3fc : 0x0b1d39, transparent: true, opacity: isSel ? 0.95 : 0.62 })));
        });

        if (map3dShowStates && !skipLabels.has(st.name)) {
          const [sx, sz] = indiaToXZ(st.center[0], st.center[1]);
          const sLbl = createStateLabelSprite(THREE, st.name, map3dTheme === 'dark');
          sLbl.position.set(sx, depth + 0.42, sz);
          scene.add(sLbl);
        }
      });

      E.INDIA_WATER_HOTSPOTS.forEach((spot) => {
        const [x, z] = indiaToXZ(spot.lng, spot.lat);
        const hP = spot.isPrimaryDemo ? 4.2 : 1.5 + (spot.stressIndex / 100) * 2.6;
        const col = spot.isPrimaryDemo ? (state.simulationActive ? 0xf43f5e : 0x06b6d4) : spot.stressIndex >= 85 ? 0xf97316 : 0x38bdf8;
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(spot.isPrimaryDemo ? 0.46 : 0.3, 0.38, hP, 20), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: spot.isPrimaryDemo ? 0.55 : 0.25 }));
        pillar.position.set(x, 1.55 + hP / 2, z);
        pillar.userData = { kind: 'hotspot', hotspot: spot };
        scene.add(pillar);
        clickables.push(pillar);
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.82, 32), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.75 }));
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(x, 1.72, z);
        scene.add(ring);
        if (spot.isPrimaryDemo) pulseRings.push(ring);

        if (map3dShowLabels) {
          const lbl = createLabelSprite(THREE, spot.name, spot.isPrimaryDemo, map3dTheme === 'dark');
          lbl.position.set(x, 2.3 + hP, z);
          lbl.userData = { kind: 'hotspot', hotspot: spot };
          scene.add(lbl);
          clickables.push(lbl);
        }
      });

      if (liveWeather) {
        const clampedLng = Math.min(97.5, Math.max(67.5, liveWeather.lng));
        const clampedLat = Math.min(37.5, Math.max(6.5, liveWeather.lat));
        const [wx, wz] = indiaToXZ(clampedLng, clampedLat);
        const regimeCol =
          liveWeather.backgroundRegime === 'high' ? 0x06b6d4 : liveWeather.backgroundRegime === 'low' ? 0xf59e0b : 0x10b981;
        const stem = new THREE.Mesh(
          new THREE.CylinderGeometry(0.16, 0.24, 5.2, 16),
          new THREE.MeshStandardMaterial({ color: regimeCol, emissive: regimeCol, emissiveIntensity: 0.7 })
        );
        stem.position.set(wx, 1.55 + 2.6, wz);
        scene.add(stem);
        const head = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.68, 0),
          new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: regimeCol, emissiveIntensity: 0.85 })
        );
        head.position.set(wx, 1.55 + 5.6, wz);
        scene.add(head);
        const wxRing = new THREE.Mesh(
          new THREE.RingGeometry(0.75, 1.15, 36),
          new THREE.MeshBasicMaterial({ color: regimeCol, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
        );
        wxRing.rotation.x = -Math.PI / 2;
        wxRing.position.set(wx, 1.78, wz);
        scene.add(wxRing);
        pulseRings.push(wxRing);

        const wxLbl = createLabelSprite(
          THREE,
          `${liveWeather.locationName} • ${liveWeather.temperatureC}°C • ${liveWeather.riverDischargeM3s} m³/s`,
          true,
          map3dTheme === 'dark'
        );
        wxLbl.position.set(wx, 8.35, wz);
        scene.add(wxLbl);
      }

      if (map3dShowVillages) {
        const vDraw = nearbyVillages.length ? nearbyVillages : (map3dSelectedHotspot.villages || []);
        vDraw.slice(0, 14).forEach((v) => {
          const [vx, vz] = indiaToXZ(Math.min(97.5, Math.max(67.5, v.lng)), Math.min(37.5, Math.max(6.5, v.lat)));
          const pin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 10), new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.45 }));
          pin.position.set(vx, 2.0, vz);
          pin.userData = { kind: 'village', village: v };
          scene.add(pin);
          clickables.push(pin);
          if (map3dShowLabels) {
            const vl = createStateLabelSprite(THREE, v.name, map3dTheme === 'dark');
            vl.position.set(vx, 2.85, vz);
            scene.add(vl);
          }
        });
        nearbyReservoirs.slice(0, 8).forEach((r) => {
          const [rx, rz] = indiaToXZ(Math.min(97.5, Math.max(67.5, r.lng)), Math.min(37.5, Math.max(6.5, r.lat)));
          const box = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.85, 0.28), new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.65 }));
          box.position.set(rx, 2.0, rz);
          scene.add(box);
        });
      }
    } else {
      const pad = new THREE.Mesh(new THREE.BoxGeometry(34, 0.8, 28), new THREE.MeshStandardMaterial({ color: map3dTheme === 'dark' ? 0x0f2544 : 0xdbeafe, roughness: 0.7 }));
      pad.position.y = -0.4;
      scene.add(pad);
      state.zones.forEach((z) => {
        const shape = new THREE.Shape();
        z.polygon.forEach(([lat, lng], idx) => {
          const [x, zz] = butiboriToXZ(lat, lng);
          if (idx === 0) shape.moveTo(x, -zz);
          else shape.lineTo(x, -zz);
        });
        shape.closePath();
        const hs = 1.2 + (z.currentDemandLiters / 3500000) * 3.4;
        const geo = new THREE.ExtrudeGeometry(shape, { depth: hs, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.12, bevelSegments: 2 });
        geo.rotateX(-Math.PI / 2);
        const hex = ZONE_HEX[z.status];
        const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: z.id === map3dSelectedZoneId ? 0.42 : 0.14, transparent: true, opacity: Math.max(0.25, map3dOpacity / 100) }));
        mesh.userData = { kind: 'zone', zoneId: z.id };
        scene.add(mesh);
        clickables.push(mesh);

        if (map3dShowLabels) {
          const [cx, cz] = butiboriToXZ(z.center[0], z.center[1]);
          const zLbl = createLabelSprite(THREE, z.code, z.id === map3dSelectedZoneId, map3dTheme === 'dark');
          zLbl.position.set(cx, hs + 1.05, cz);
          zLbl.userData = { kind: 'zone', zoneId: z.id };
          scene.add(zLbl);
          clickables.push(zLbl);
        }
      });

      state.reservoirs.forEach((r) => {
        const [x, z] = butiboriToXZ(r.coordinates[0], r.coordinates[1]);
        const pct = Math.max(0.1, r.currentLevelLiters / r.totalCapacityLiters);
        const maxH = 4.2;
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, maxH, 24), new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.28 }));
        shell.position.set(x, maxH / 2, z);
        scene.add(shell);
        const wH = maxH * pct;
        const wc = pct * 100 <= state.thresholds.lowReservoirPct ? 0xf43f5e : 0x06b6d4;
        const water = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, wH, 24), new THREE.MeshStandardMaterial({ color: wc, emissive: wc, emissiveIntensity: 0.35 }));
        water.position.set(x, wH / 2, z);
        scene.add(water);
      });

      if (map3dShowPipes) {
        state.pipelines.forEach((p) => {
          const pts = p.path.map(([lat, lng]) => {
            const [x, z] = butiboriToXZ(lat, lng);
            return new THREE.Vector3(x, 0.45, z);
          });
          const curve = new THREE.CatmullRomCurve3(pts);
          const tc = p.status === 'critical' ? 0xf43f5e : p.status === 'low' ? 0xf97316 : 0x38bdf8;
          scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.14, 8, false), new THREE.MeshStandardMaterial({ color: tc, emissive: tc, emissiveIntensity: 0.4 })));
          const bead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }));
          scene.add(bead);
          flowParticles.push({ mesh: bead, curve, t: Math.random(), speed: 0.0055 });
        });
      }

      if (map3dShowSensors) {
        state.sensors.forEach((s) => {
          const [x, z] = butiboriToXZ(s.coordinates[0], s.coordinates[1]);
          const off = s.connectionStatus === 'disconnected';
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 16), new THREE.MeshStandardMaterial({ color: off ? 0x64748b : 0x22d3ee, emissive: off ? 0 : 0x06b6d4, emissiveIntensity: 0.6 }));
          orb.position.set(x, 1.0, z);
          orb.userData = { kind: 'zone', zoneId: s.zoneId };
          scene.add(orb);
          clickables.push(orb);
        });
      }
    }

    const ray = new THREE.Raycaster();
    const ptr = new THREE.Vector2();
    let down = { x: 0, y: 0 };
    const onDown = (e) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e) => {
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      ptr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      ray.setFromCamera(ptr, camera);
      const hits = ray.intersectObjects(clickables, false);
      if (hits.length > 0) {
        const d = hits[0].object.userData;
        if (d.kind === 'zone') { map3dSelectedZoneId = d.zoneId; render(); }
        else if (d.kind === 'hotspot') {
          map3dSelectedHotspot = d.hotspot;
          fetchWeatherForCoords({
            locationName: d.hotspot.name.split('(')[0].trim(),
            adminRegion: d.hotspot.state,
            country: 'India',
            lat: d.hotspot.lat,
            lng: d.hotspot.lng,
          });
          if (d.hotspot.isPrimaryDemo) map3dScope = 'butibori';
          render();
        } else if (d.kind === 'village' && d.village) {
          fetchWeatherForCoords({ locationName: d.village.name, adminRegion: map3dSelectedStateName, country: 'India', lat: d.village.lat, lng: d.village.lng });
          render();
        } else if (d.kind === 'state') {
          map3dSelectedStateName = d.stateName;
          const m = E.INDIA_WATER_HOTSPOTS.find((h) => h.state.toLowerCase().includes(d.stateName.toLowerCase()));
          if (m) {
            map3dSelectedHotspot = m;
            fetchWeatherForCoords({
              locationName: m.name.split('(')[0].trim(),
              adminRegion: m.state,
              country: 'India',
              lat: m.lat,
              lng: m.lng,
            });
          }
          render();
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', onDown);
    renderer.domElement.addEventListener('pointerup', onUp);

    let raf = 0;
    let tick = 0;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      tick += 0.04;
      flowParticles.forEach((fp) => { fp.t = (fp.t + fp.speed) % 1; fp.mesh.position.copy(fp.curve.getPointAt(fp.t)); });
      pulseRings.forEach((r, i) => { const s = 1 + Math.sin(tick + i) * 0.14; r.scale.set(s, s, 1); });
      if (map3dSpinRemaining > 0) {
        const step = Math.min(map3dSpinRemaining, 0.045);
        map3dSpinRemaining -= step;
        const offset = camera.position.clone().sub(controls.target);
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), step);
        camera.position.copy(controls.target).add(offset);
        camera.lookAt(controls.target);
      }
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    window._set3DCam = (preset) => {
      controls.target.set(0, 0, 0);
      if (preset === 'top') camera.position.set(0, 44, 2);
      else if (preset === 'horizon') camera.position.set(0, 11, 34);
      else camera.position.set(15, 25, 27);
      controls.update();
    };

    cleanupThree3D = () => {
      map3dSavedCam = {
        pos: [camera.position.x, camera.position.y, camera.position.z],
        target: [controls.target.x, controls.target.y, controls.target.z],
      };
      cancelAnimationFrame(raf);
      renderer.domElement.removeEventListener('pointerdown', onDown);
      renderer.domElement.removeEventListener('pointerup', onUp);
      controls.dispose();
      renderer.dispose();
    };
  }

  function mountGoogle3DScene(container) {
    if (!container || !googleMapsKey.trim()) return;
    const loadG = () => new Promise((resolve, reject) => {
      if (window.google?.maps?.importLibrary) { window.google.maps.importLibrary('maps3d').then(resolve).catch(reject); return; }
      const ex = document.getElementById('google-maps-3d-sdk');
      if (ex) ex.remove();
      const s = document.createElement('script');
      s.id = 'google-maps-3d-sdk';
      s.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(googleMapsKey.trim())}&libraries=maps3d&loading=async`;
      s.async = true;
      s.onload = () => window.google?.maps?.importLibrary ? window.google.maps.importLibrary('maps3d').then(resolve).catch(reject) : reject(new Error('Google Maps 3D init failed.'));
      s.onerror = () => reject(new Error('Failed to load Google Maps 3D script. Check Demo Key.'));
      document.head.appendChild(s);
    });

    loadG().then(() => {
      googleMapsNotice = '';
      container.innerHTML = '';
      const el = document.createElement('gmp-map-3d');
      el.setAttribute('center', map3dScope === 'india' ? (liveWeather ? `${liveWeather.lat},${liveWeather.lng},80000` : '22.5,79.0,150000') : '20.922,78.997,290');
      el.setAttribute('range', map3dScope === 'india' ? (liveWeather ? '1100000' : '2600000') : '3800');
      el.setAttribute('tilt', map3dScope === 'india' ? (liveWeather ? '42' : '32') : '58');
      el.setAttribute('heading', '335');
      el.setAttribute('mode', 'SATELLITE');
      el.style.width = '100%';
      el.style.height = '100%';
      el.style.display = 'block';
      if (map3dScope === 'india') {
        if (liveWeather) {
          const lmk = document.createElement('gmp-marker');
          lmk.setAttribute('position', `${liveWeather.lat},${liveWeather.lng}`);
          lmk.setAttribute('altitude-mode', 'RELATIVE_TO_GROUND');
          lmk.setAttribute('title', `${liveWeather.locationName} (Live): ${liveWeather.temperatureC}°C • ${liveWeather.conditionLabel}`);
          el.appendChild(lmk);
        }
        E.INDIA_WATER_HOTSPOTS.forEach((spot) => {
          const mk = document.createElement('gmp-marker');
          mk.setAttribute('position', `${spot.lat},${spot.lng}`);
          mk.setAttribute('altitude-mode', 'RELATIVE_TO_GROUND');
          mk.setAttribute('title', `${spot.name} (${spot.state})`);
          el.appendChild(mk);
        });
      }
      state.zones.forEach((z) => {
        const poly = document.createElement('gmp-polygon-3d');
        poly.setAttribute('stroke-color', '#ffffff');
        poly.setAttribute('stroke-width', z.id === map3dSelectedZoneId ? '4' : '2');
        poly.setAttribute('fill-color', z.status === 'critical' ? '#f43f5e99' : z.status === 'low' ? '#f9731699' : z.status === 'healthy' ? '#10b98199' : '#0ea5e999');
        poly.setAttribute('extruded', 'true');
        poly.setAttribute('altitude-mode', 'RELATIVE_TO_GROUND');
        z.polygon.forEach(([lat, lng]) => {
          const pt = document.createElement('gmp-lat-lng-altitude');
          pt.setAttribute('lat', String(lat)); pt.setAttribute('lng', String(lng)); pt.setAttribute('altitude', String(z.id === map3dSelectedZoneId ? 120 : 75));
          poly.appendChild(pt);
        });
        el.appendChild(poly);
      });
      container.appendChild(el);
    }).catch((err) => {
      googleMapsNotice = `${err.message} Switched back to built-in 3D WebGL.`;
      map3dEngine = 'three_3d';
      localStorage.setItem('aquacity_3d_engine', 'three_3d');
      render();
    });
  }

  function renderMap3DPage(main) {
    main.innerHTML = `
      <div class="space-y-5 fade-in-panel">
        <div class="glass-panel space-y-3 rounded-2xl p-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div class="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span class="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-medium text-sky-800">3D INDIAN WATER ATLAS</span>
              <span>Interactive 3D India topographic relief &amp; Butibori 6-zone municipal grid. Drag to orbit, scroll to zoom.</span>
            </div>
            <div class="flex gap-2 text-xs">
              <button onclick="set3DScope('india')" class="rounded-lg border px-3 py-1.5 font-semibold ${map3dScope === 'india' ? 'border-[#0B1D39] bg-[#0B1D39] text-white' : 'border-slate-200 bg-white text-slate-700'}">3D India Atlas</button>
              <button onclick="set3DScope('butibori')" class="rounded-lg border px-3 py-1.5 font-semibold ${map3dScope === 'butibori' ? 'border-[#0284C7] bg-[#0284C7] text-white' : 'border-slate-200 bg-white text-slate-700'}">Butibori 3D Grid</button>
            </div>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3 text-xs">
            <div class="flex flex-wrap items-center gap-2">
              <span class="font-semibold">3D Engine:</span>
              <button onclick="set3DEngine('three_3d')" class="rounded-lg border px-2.5 py-1 font-medium ${map3dEngine === 'three_3d' ? 'border-[#0B1D39] bg-[#0B1D39] text-white' : 'border-slate-200 bg-white'}">Built-in 3D WebGL (No Key)</button>
              <button onclick="set3DEngine('google_3d')" class="rounded-lg border px-2.5 py-1 font-medium ${map3dEngine === 'google_3d' ? 'border-[#0284C7] bg-[#0284C7] text-white' : 'border-slate-200 bg-white'}">Google Maps 3D (Photorealistic)</button>
            </div>
            <form onsubmit="applyGoogleKey(event)" class="flex flex-wrap items-center gap-2">
              <input id="googleKeyInput" type="password" value="${googleMapsKey}" placeholder="Paste Google Maps Demo Key..." class="w-56 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-mono-data text-xs outline-none focus:border-sky-400" />
              <button type="submit" class="rounded-lg bg-[#0284C7] px-3 py-1 font-semibold text-white">Activate Google 3D</button>
              <a href="https://mapsplatform.google.com/intl/en_in/maps-demo-key/?utm_experiment=13103295" target="_blank" rel="noopener" class="font-medium text-sky-700 hover:underline">Get Demo Key ↗</a>
            </form>
          </div>
          ${googleMapsNotice ? `<div class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-900">${googleMapsNotice}</div>` : ''}
          <div class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3 text-xs">
            <form onsubmit="searchWeatherLocation(event)" class="flex flex-wrap items-center gap-2">
              <input id="mapWeatherLocationInput" type="text" value="${liveWeather ? liveWeather.locationName : savedWeatherLoc.locationName}" placeholder="Enter city or town (e.g. Nagpur, Mumbai, Jaipur)..." class="w-64 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0B1D39] outline-none focus:border-sky-400 sm:w-72" />
              <button type="submit" class="rounded-lg bg-[#0B1D39] px-3 py-1.5 font-semibold text-white hover:bg-sky-700">${weatherLoading ? 'Fetching...' : 'Pin Location & Sync Weather'}</button>
            </form>
            ${liveWeather ? `<div class="flex flex-wrap items-center gap-2"><span class="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 font-medium text-[#0B1D39]">${liveWeather.locationName}${liveWeather.adminRegion ? `, ${liveWeather.adminRegion}` : ''} • <strong>${liveWeather.temperatureC}°C</strong> • ${liveWeather.conditionLabel}</span><span class="rounded-full border px-2.5 py-1 font-semibold ${liveWeather.backgroundRegime === 'high' ? 'border-cyan-300 bg-cyan-50 text-cyan-900' : liveWeather.backgroundRegime === 'low' ? 'border-amber-300 bg-amber-50 text-amber-900' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}">Backdrop: ${liveWeather.backgroundRegime === 'high' ? 'Flooded Rain' : liveWeather.backgroundRegime === 'low' ? 'Disaster / Heat' : 'Greenery'}</span></div>` : ''}
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div class="glass-panel rounded-2xl p-3 xl:col-span-8">
            <div class="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <div class="flex flex-wrap gap-1.5">
                ${map3dScope === 'india'
                  ? E.INDIA_WATER_HOTSPOTS.map((sp) => `<button onclick="select3DHotspot('${sp.id}')" class="rounded-lg border px-2.5 py-1 text-xs font-medium ${map3dSelectedHotspot.id === sp.id ? 'border-[#0B1D39] bg-[#0B1D39] text-white' : 'border-slate-200 bg-white'}">${sp.name.split('(')[0].trim()}</button>`).join('')
                  : state.zones.map((z) => `<button onclick="select3DZone('${z.id}')" class="rounded-lg border px-2.5 py-1 text-xs font-medium ${z.id === map3dSelectedZoneId ? 'border-[#0B1D39] bg-[#0B1D39] text-white' : 'border-slate-200 bg-white'}">${z.code}</button>`).join('')}
              </div>
              ${map3dEngine === 'three_3d' ? `<div class="flex flex-wrap gap-1.5 text-[11px]"><button onclick="spinMap360()" class="rounded-lg border border-cyan-300 bg-cyan-50 px-2.5 py-1 font-semibold text-sky-900 hover:bg-cyan-100">Spin 360°</button><button id="rotate3dBtn" onclick="toggle3DRotate()" class="rounded-lg border px-2 py-1 font-medium ${map3dAutoRotate ? 'border-sky-300 bg-sky-50 text-sky-800' : 'border-slate-200 bg-white text-slate-600'}">${map3dAutoRotate ? 'Rotating 3D' : 'Paused Spin'}</button><button onclick="window._set3DCam && window._set3DCam('iso')" class="rounded-lg border border-slate-200 bg-white px-2 py-1">3D Iso</button><button onclick="window._set3DCam && window._set3DCam('horizon')" class="rounded-lg border border-slate-200 bg-white px-2 py-1">Low Tilt</button><button onclick="window._set3DCam && window._set3DCam('top')" class="rounded-lg border border-slate-200 bg-white px-2 py-1">Top View</button></div>` : ''}
            </div>
            <div class="relative h-[500px] w-full overflow-hidden rounded-xl border border-slate-200 sm:h-[550px]">
              <div id="map3dViewport" class="h-full w-full bg-[#071224]"></div>
              ${map3dEngine === 'three_3d' ? `
                <div class="absolute bottom-3 left-3 z-10 w-60 rounded-xl border border-sky-400/20 bg-[#07162C]/88 p-3 text-xs text-slate-100 backdrop-blur-md">
                  <div class="mb-2 flex items-center justify-between font-semibold text-sky-300"><span>3D Controls</span><div class="flex gap-1"><button onclick="set3DTheme('dark')" class="rounded px-1.5 py-0.5 text-[10px] ${map3dTheme === 'dark' ? 'bg-sky-500 text-white' : 'bg-white/10'}">Dark</button><button onclick="set3DTheme('light')" class="rounded px-1.5 py-0.5 text-[10px] ${map3dTheme === 'light' ? 'bg-sky-500 text-white' : 'bg-white/10'}">Light</button></div></div>
                  <div class="flex justify-between text-[11px] text-slate-300"><span>Opacity</span><span class="font-mono-data">${map3dOpacity}%</span></div>
                  <input type="range" min="30" max="100" value="${map3dOpacity}" onchange="set3DOpacity(Number(this.value))" class="mt-1 w-full accent-cyan-400" />
                  <div class="flex gap-1.5 mt-2">
                    <button onclick="toggle3DLabels()" class="flex-1 rounded-lg py-1 text-[11px] font-medium ${map3dShowLabels ? 'border border-cyan-400/40 bg-sky-500/30 text-cyan-200' : 'bg-white/10 text-slate-400'}">${map3dScope === 'india' ? 'City Names' : 'Zone Labels'}</button>
                    ${map3dScope === 'india' ? `<button onclick="toggle3DStates()" class="flex-1 rounded-lg py-1 text-[11px] font-medium ${map3dShowStates ? 'border border-cyan-400/40 bg-sky-500/30 text-cyan-200' : 'bg-white/10 text-slate-400'}">State Names</button><button onclick="toggle3DVillages()" class="flex-1 rounded-lg py-1 text-[11px] font-medium ${map3dShowVillages ? 'border border-emerald-400/40 bg-emerald-500/30 text-emerald-200' : 'bg-white/10 text-slate-400'}">Villages</button>` : ''}
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
          <div class="glass-panel flex flex-col justify-between rounded-2xl p-5 xl:col-span-4">${build3DInspectorHtml()}</div>
        </div>
      </div>
    `;

    const vp = document.getElementById('map3dViewport');
    if (map3dEngine === 'google_3d' && googleMapsKey.trim()) mountGoogle3DScene(vp);
    else mountThree3DScene(vp);
  }

  // ---------------- 2B. INDIA'S WATER WEALTH (WRIS) ----------------
  function renderWrisPage(main) {
    const W = E.INDIA_WATER_WEALTH;
    const dischargeRows = (liveWeather && liveWeather.dailyDischargeSeries) || [];
    main.innerHTML = `
      <div class="space-y-6 fade-in-panel">
        <div class="glass-panel rounded-2xl p-5 space-y-3">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span class="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">LIVE HYDROLOGY + INDIA-WRIS BASELINE</span>
              <h2 class="mt-2 font-display text-xl font-bold text-[#0B1D39]">${tr('nav.wris')}</h2>
              <p class="text-xs text-slate-600">Published CWC / NCIWRD records from indiawris.gov.in combined with real-time Open-Meteo river discharge, soil moisture, and OpenStreetMap villages/dams.</p>
            </div>
            <a href="https://indiawris.gov.in/wiki/doku.php?id=india_s_water_wealth" target="_blank" rel="noopener" class="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800 hover:bg-sky-100">India-WRIS Reference ↗</a>
          </div>
        </div>

        ${liveWeather ? `
          <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <div class="glass-panel rounded-2xl p-5 xl:col-span-7">
              <h3 class="font-display text-base font-bold text-[#0B1D39]">Live Catchment Hydrology — ${liveWeather.locationName}${liveWeather.adminRegion ? `, ${liveWeather.adminRegion}` : ''}</h3>
              <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div class="rounded-xl border border-slate-200 bg-slate-50 p-3"><div class="text-[11px] text-slate-500">River Discharge</div><div class="mt-1 font-mono-data text-lg font-bold text-[#0284C7]">${liveWeather.riverDischargeM3s} m³/s</div></div>
                <div class="rounded-xl border border-slate-200 bg-slate-50 p-3"><div class="text-[11px] text-slate-500">Soil Moisture</div><div class="mt-1 font-mono-data text-lg font-bold text-emerald-700">${liveWeather.soilMoisturePct}%</div></div>
                <div class="rounded-xl border border-slate-200 bg-slate-50 p-3"><div class="text-[11px] text-slate-500">Evapotranspiration</div><div class="mt-1 font-mono-data text-lg font-bold text-amber-700">${liveWeather.evapotranspirationMm} mm/h</div></div>
                <div class="rounded-xl border border-slate-200 bg-slate-50 p-3"><div class="text-[11px] text-slate-500">Live Rain</div><div class="mt-1 font-mono-data text-lg font-bold text-[#0B1D39]">${liveWeather.rainMm} mm</div></div>
              </div>
              <div class="mt-4 h-56"><canvas id="wrisDischargeChart"></canvas></div>
            </div>
            <div class="glass-panel rounded-2xl p-5 xl:col-span-5 space-y-3">
              <h3 class="font-display text-base font-bold text-[#0B1D39]">Nearby Dams, Reservoirs &amp; Villages</h3>
              <div class="text-xs font-semibold text-sky-800">Dams &amp; Reservoirs (${nearbyReservoirs.length})</div>
              <div class="max-h-28 space-y-1 overflow-y-auto text-xs">${nearbyReservoirs.length ? nearbyReservoirs.map((r) => `<div class="flex justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5"><span><strong>${r.name}</strong> (${r.kind})</span><span class="font-mono-data text-slate-500">${r.distanceKm} km</span></div>`).join('') : '<div class="text-slate-500">Scanning OSM dams around selected location...</div>'}</div>
              <div class="text-xs font-semibold text-emerald-800">${tr('map.villagesTitle')} (${nearbyVillages.length})</div>
              <div class="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto">${nearbyVillages.map((v) => `<button onclick="selectVillageCoord('${v.name.replace(/'/g, '')}', ${v.lat}, ${v.lng})" class="rounded-lg border border-emerald-200 bg-emerald-50/70 px-2 py-1 text-[11px] font-medium text-emerald-950 hover:bg-emerald-100">${v.name} <span class="font-mono-data text-[10px]">${v.distanceKm}km</span></button>`).join('')}</div>
            </div>
          </div>
        ` : ''}

        <div class="glass-panel rounded-2xl p-5">
          <h3 class="mb-3 font-display text-base font-bold text-[#0B1D39]">India-WRIS Macro National Water Budget</h3>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            ${W.nationalBudget.map((b) => `<div class="rounded-xl border border-slate-200 bg-white/85 p-3.5"><div class="text-[11px] text-slate-500">${b.metric}</div><div class="mt-1 font-display text-2xl font-bold text-[#0B1D39]">${b.value} <span class="font-mono-data text-xs text-[#0284C7]">${b.unit}</span></div><div class="mt-1 text-[11px] text-slate-600">${b.notes}</div></div>`).join('')}
          </div>
        </div>

        <div class="glass-panel rounded-2xl p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-display text-base font-bold text-[#0B1D39]">NWDP India Water Sector: Usage, Storage &amp; Wastage</h3>
            <a href="https://nwdp.nwic.gov.in/about/indiawatersector" target="_blank" rel="noopener" class="text-xs font-semibold text-sky-700 hover:underline">nwdp.nwic.gov.in/about/indiawatersector ↗</a>
          </div>
          <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
            ${(W.nwdpWaterSector || []).map((c) => `<div class="rounded-xl border border-slate-200 bg-white/85 p-3.5 text-xs"><div class="text-[10px] font-bold uppercase text-sky-700">${c.category}</div><div class="mt-0.5 font-display text-base font-bold text-[#0B1D39]">${c.headlineMetric}</div><div class="font-semibold">${c.title}</div><p class="mt-1 text-slate-600">${c.detail}</p></div>`).join('')}
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 xl:grid-cols-12">
          <div class="glass-panel rounded-2xl p-5 xl:col-span-6"><h3 class="mb-3 font-display text-base font-bold">Per Capita Availability (m³/year)</h3><div class="h-60"><canvas id="wrisPerCapitaChart"></canvas></div></div>
          <div class="glass-panel rounded-2xl p-5 xl:col-span-6"><h3 class="mb-3 font-display text-base font-bold">Sectoral Water Demand Projections (BCM)</h3><div class="h-60"><canvas id="wrisSectorChart"></canvas></div></div>
        </div>

        <div class="glass-panel rounded-2xl p-5">
          <h3 class="mb-3 font-display text-base font-bold">India River Basin-Wise Water Wealth (BCM)</h3>
          <div class="overflow-x-auto"><table class="w-full text-left text-xs"><thead><tr class="border-b border-slate-200 text-slate-500"><th class="pb-2">Basin</th><th class="pb-2">Surface Flow (BCM)</th><th class="pb-2">Groundwater (BCM)</th><th class="pb-2">Status</th></tr></thead><tbody class="divide-y divide-slate-100">${W.riverBasins.map((r) => `<tr><td class="py-2 font-semibold">${r.basin}</td><td class="py-2 font-mono-data font-bold text-[#0284C7]">${r.surfaceBcm}</td><td class="py-2 font-mono-data">${r.groundBcm ?? 'Composite'}</td><td class="py-2">${r.status}</td></tr>`).join('')}</tbody></table></div>
        </div>
      </div>
    `;

    if (dischargeRows.length && document.getElementById('wrisDischargeChart')) {
      activeCharts.push(new Chart(document.getElementById('wrisDischargeChart'), {
        type: 'line',
        data: { labels: dischargeRows.map((d) => d.date), datasets: [{ label: 'River Discharge (m³/s)', data: dischargeRows.map((d) => d.dischargeM3s), borderColor: '#0284C7', backgroundColor: 'rgba(14,165,233,0.18)', fill: true }, { label: 'Climatological Mean', data: dischargeRows.map((d) => d.meanM3s), borderColor: '#10b981', borderDash: [4, 4] }] },
        options: { responsive: true, maintainAspectRatio: false },
      }));
    }
    if (document.getElementById('wrisPerCapitaChart')) {
      activeCharts.push(new Chart(document.getElementById('wrisPerCapitaChart'), {
        type: 'line',
        data: { labels: W.perCapitaTrend.map((p) => p.year), datasets: [{ label: 'Per Capita (m³)', data: W.perCapitaTrend.map((p) => p.perCapitaM3), borderColor: '#0284C7', borderWidth: 3 }] },
        options: { responsive: true, maintainAspectRatio: false },
      }));
    }
    if (document.getElementById('wrisSectorChart')) {
      activeCharts.push(new Chart(document.getElementById('wrisSectorChart'), {
        type: 'bar',
        data: { labels: W.sectoralDemandBcm.map((s) => s.sector), datasets: [{ label: '2010', data: W.sectoralDemandBcm.map((s) => s.y2010), backgroundColor: '#94a3b8' }, { label: '2025', data: W.sectoralDemandBcm.map((s) => s.y2025), backgroundColor: '#0ea5e9' }, { label: '2050', data: W.sectoralDemandBcm.map((s) => s.y2050), backgroundColor: '#0B1D39' }] },
        options: { responsive: true, maintainAspectRatio: false },
      }));
    }
  }

  // ---------------- 3. AI DEMAND FORECAST ----------------
  function renderForecastPage(main) {
    const fc = E.computeCityForecast(state);
    const fs = state.forecastSettings;

    main.innerHTML = `
      <div class="space-y-6 fade-in-panel">
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div class="glass-panel rounded-2xl p-4"><div class="text-xs text-slate-500">Predicted 7-Day Demand</div><div class="mt-2 font-display text-2xl font-bold">${fmtMld(fc.predictedNext7DaysTotalLiters)}</div><div class="mt-1 text-xs text-slate-500">Avg ${fmtMld(fc.predictedNext7DaysTotalLiters / 7)}/day</div></div>
          <div class="glass-panel rounded-2xl p-4"><div class="text-xs text-slate-500">Expected 7-Day Shortage</div><div class="mt-2 font-display text-2xl font-bold ${fc.expectedShortageTotalLiters > 0 ? 'text-rose-600' : 'text-emerald-700'}">${fmtMld(fc.expectedShortageTotalLiters)}</div><div class="mt-1 text-xs text-slate-500">${fc.expectedShortageTotalLiters > 0 ? 'Allocation balancing advised' : 'Supply covers forecast'}</div></div>
          <div class="glass-panel rounded-2xl p-4"><div class="text-xs text-slate-500">Peak Consumption Periods</div><div class="mt-2 font-display text-sm font-bold">${fc.peakWindowLabel}</div><div class="mt-1 text-xs text-slate-500">Morning &amp; evening municipal surge</div></div>
          <div class="glass-panel rounded-2xl p-4"><div class="text-xs text-slate-500">Backtest Model Accuracy</div><div class="mt-2 font-display text-2xl font-bold text-[#0284C7]">${fc.modelAccuracyPct}%</div><div class="mt-1 text-xs text-slate-500">Weighted Moving Average MVP</div></div>
        </div>

        <div class="glass-panel rounded-2xl p-5">
          <h2 class="font-display text-base font-bold">Transparent Forecasting Drivers (Explainable MVP)</h2>
          <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div class="text-xs font-semibold">Season</div>
              <div class="mt-2 grid grid-cols-3 gap-1">
                ${['winter', 'summer', 'monsoon'].map((s) => `<button onclick="updateForecast('season','${s}')" class="rounded-lg py-1.5 text-xs font-medium capitalize ${fs.season === s ? 'bg-[#0B1D39] text-white' : 'border border-slate-200 bg-white'}">${s}</button>`).join('')}
              </div>
            </div>
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div class="flex justify-between text-xs font-semibold"><span>Ambient Temp</span><span class="font-mono-data text-sky-700">${fs.ambientTempC}°C</span></div>
              <input type="range" min="20" max="45" value="${fs.ambientTempC}" onchange="updateForecast('ambientTempC', Number(this.value))" class="mt-3 w-full accent-[#0284C7]" />
            </div>
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div class="flex justify-between text-xs font-semibold"><span>Population Growth</span><span class="font-mono-data text-sky-700">+${fs.populationGrowthPct}%</span></div>
              <input type="range" min="-2" max="10" step="0.5" value="${fs.populationGrowthPct}" onchange="updateForecast('populationGrowthPct', Number(this.value))" class="mt-3 w-full accent-[#0284C7]" />
            </div>
            <div class="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div class="text-xs font-semibold">Forecast Horizon</div>
              <div class="mt-2 grid grid-cols-3 gap-1">
                ${[3, 7, 14].map((d) => `<button onclick="updateForecast('horizonDays',${d})" class="rounded-lg py-1.5 font-mono-data text-xs font-semibold ${fs.horizonDays === d ? 'bg-[#0284C7] text-white' : 'border border-slate-200 bg-white'}">${d}d</button>`).join('')}
              </div>
            </div>
          </div>
          <div class="mt-5 h-80"><canvas id="forecastMainChart"></canvas></div>
        </div>

        <div class="glass-panel rounded-2xl p-5">
          <h2 class="mb-3 font-display text-base font-bold">Zone-Wise Demand Predictions</h2>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[650px] text-left text-xs">
              <thead><tr class="border-b border-slate-200 text-slate-500"><th class="pb-2">Supply Zone</th><th class="pb-2">Predicted Avg/Day</th><th class="pb-2">Peak Load</th><th class="pb-2">Current Supply</th><th class="pb-2">Expected Gap</th></tr></thead>
              <tbody class="divide-y divide-slate-100">
                ${fc.zoneSummaries.map((zs) => `<tr>
                  <td class="py-2.5 font-semibold">${zs.zoneName}</td>
                  <td class="py-2.5 font-mono-data text-[#0284C7]">${fmtL(zs.avgDailyForecastLiters, true)}</td>
                  <td class="py-2.5 font-mono-data">${fmtL(zs.peakDayLiters, true)}</td>
                  <td class="py-2.5 font-mono-data">${fmtL(zs.currentSupplyLiters, true)}</td>
                  <td class="py-2.5 font-mono-data font-semibold ${zs.expectedGapLiters < 0 ? 'text-rose-600' : 'text-emerald-700'}">${zs.expectedGapLiters >= 0 ? '+' : '-'}${fmtL(Math.abs(zs.expectedGapLiters), true)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    activeCharts.push(
      new Chart(document.getElementById('forecastMainChart'), {
        type: 'line',
        data: {
          labels: fc.series.map((p) => p.dayName),
          datasets: [
            { label: 'Measured Historical Demand (ML)', data: fc.series.map((p) => p.measuredDemandLiters ? Number((p.measuredDemandLiters / 1e6).toFixed(2)) : null), borderColor: '#0B1D39', borderWidth: 3, tension: 0.25 },
            { label: 'AI Forecast Demand (ML)', data: fc.series.map((p) => p.forecastDemandLiters ? Number((p.forecastDemandLiters / 1e6).toFixed(2)) : null), borderColor: '#0284C7', borderDash: [6, 4], borderWidth: 3, tension: 0.25 },
            { label: 'Projected Supply (ML)', data: fc.series.map((p) => Number((p.projectedSupplyLiters / 1e6).toFixed(2))), borderColor: '#10B981', borderWidth: 2, tension: 0.25 },
          ],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
      })
    );
  }

  // ---------------- 5. SMART ALLOCATION ----------------
  function renderAllocationPage(main) {
    const totalSupply = state.zones.reduce((a, z) => a + z.currentSupplyLiters, 0);
    const allocs = E.computeSmartAllocations(state.zones, totalSupply);

    main.innerHTML = `
      <div class="space-y-6 fade-in-panel">
        <div class="glass-panel rounded-2xl border-amber-200 bg-amber-50/50 p-4 text-xs text-amber-950">
          <strong>Advisory Decision-Support Only:</strong> Recommendations are <strong>never automatically actuated</strong> on municipal valves. Engineers must review and approve schedules manually.
        </div>

        <div class="glass-panel rounded-2xl p-5">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 class="font-display text-base font-bold">Demand vs Current Supply vs Proposed Allocation</h2>
            <button onclick="clearManualAllocations()" class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium hover:border-sky-300">Auto-Optimize All</button>
          </div>
          <div class="h-72"><canvas id="allocationChart"></canvas></div>
        </div>

        <div class="glass-panel space-y-3 rounded-2xl p-5">
          <h2 class="font-display text-base font-bold">Priority Weights &amp; Manual Adjustment</h2>
          ${allocs.map((a) => `
            <div class="rounded-xl border border-slate-200 bg-white p-4">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div class="font-display text-sm font-bold">${a.zoneName} <span class="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">${a.dominantCategory}</span></div>
                  <p class="mt-1 text-xs text-slate-600">${a.rationale}</p>
                </div>
                <div class="flex gap-4 font-mono-data text-xs">
                  <div><span class="text-slate-400">Demand:</span> <strong>${fmtL(a.demandLiters, true)}</strong></div>
                  <div><span class="text-slate-400">Proposed:</span> <strong class="text-[#0284C7]">${fmtL(a.effectiveAllocationLiters, true)}</strong></div>
                  <div><span class="text-slate-400">Coverage:</span> <strong>${a.coveragePct.toFixed(1)}%</strong></div>
                </div>
              </div>
              <div class="mt-3 grid grid-cols-1 gap-4 border-t border-slate-100 pt-3 md:grid-cols-2">
                <div>
                  <div class="flex justify-between text-xs"><span>Priority Weight</span><span class="font-mono-data font-bold">${a.priorityWeight}/100</span></div>
                  <input type="range" min="10" max="100" step="2" value="${a.priorityWeight}" onchange="setZonePriority('${a.zoneId}', Number(this.value))" class="mt-1.5 w-full accent-[#0B1D39]" />
                </div>
                <div>
                  <div class="flex justify-between text-xs"><span>Manual Allocation</span><span class="font-mono-data font-bold text-[#0284C7]">${fmtL(a.effectiveAllocationLiters, true)}</span></div>
                  <input type="range" min="${Math.round(a.demandLiters * 0.4)}" max="${Math.round(a.demandLiters * 1.25)}" step="25000" value="${a.effectiveAllocationLiters}" onchange="setManualAlloc('${a.zoneId}', Number(this.value))" class="mt-1.5 w-full accent-[#0284C7]" />
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;

    activeCharts.push(
      new Chart(document.getElementById('allocationChart'), {
        type: 'bar',
        data: {
          labels: allocs.map((a) => a.zoneName.split('—')[0].trim()),
          datasets: [
            { label: 'Demand (ML)', data: allocs.map((a) => Number((a.demandLiters / 1e6).toFixed(2))), backgroundColor: '#0B1D39', borderRadius: 4 },
            { label: 'Current Supply (ML)', data: allocs.map((a) => Number((a.currentSupplyLiters / 1e6).toFixed(2))), backgroundColor: '#94A3B8', borderRadius: 4 },
            { label: 'Proposed Allocation (ML)', data: allocs.map((a) => Number((a.effectiveAllocationLiters / 1e6).toFixed(2))), backgroundColor: '#06B6D4', borderRadius: 4 },
          ],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
      })
    );
  }

  // ---------------- 6. ANOMALIES ----------------
  function renderAnomaliesPage(main) {
    const diags = E.evaluateAnomalies(state);
    const W = E.INDIA_WATER_WEALTH;
    const wastageCards = (W.nwdpWaterSector || []).filter((x) => x.category === 'Wastage & Loss' || x.category === 'Usage');
    const q = (window._anomFilter || '').toLowerCase();
    const indiaRows = E.INDIA_WATER_HOTSPOTS.filter((s) => !q || s.name.toLowerCase().includes(q) || s.state.toLowerCase().includes(q) || (s.villages || []).some((v) => v.name.toLowerCase().includes(q)));

    main.innerHTML = `
      <div class="space-y-6 fade-in-panel">
        <div class="glass-panel rounded-2xl p-5 space-y-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span class="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">NWDP WASTAGE + LIVE HYDROLOGY</span>
              <h2 class="mt-1 font-display text-lg font-bold">All-India Leakage, Wastage &amp; Anomaly Surveillance</h2>
              <p class="text-xs text-slate-600">NWDP wastage/pollution metrics (<a class="text-sky-700 underline" href="https://nwdp.nwic.gov.in/about/indiawatersector" target="_blank" rel="noopener">nwdp.nwic.gov.in/about/indiawatersector</a>) + live Open-Meteo hydrology anomalies across Indian cities &amp; villages.</p>
            </div>
            <form onsubmit="searchWeatherLocation(event)" class="flex gap-2">
              <input type="text" placeholder="Audit city or village..." class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-sky-400" />
              <button type="submit" class="rounded-xl bg-[#0B1D39] px-3 py-1.5 text-xs font-semibold text-white">Audit Location</button>
            </form>
          </div>
          <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
            ${wastageCards.map((c) => `<div class="rounded-xl border border-amber-200 bg-amber-50/55 p-3 text-xs"><div class="text-[10px] font-bold uppercase text-amber-800">NWDP • ${c.category}</div><div class="mt-0.5 font-display text-base font-bold">${c.headlineMetric}</div><p class="mt-1 text-slate-700">${c.detail}</p></div>`).join('')}
          </div>
          ${liveWeather ? `<div class="rounded-xl border border-sky-200 bg-sky-50/60 p-3 text-xs"><strong>Live Catchment Audit (${liveWeather.locationName}):</strong> River Flow <strong>${liveWeather.riverDischargeM3s} m³/s</strong> • Evaporation ET₀ <strong>${liveWeather.evapotranspirationMm} mm/hr</strong> • Soil Moisture <strong>${liveWeather.soilMoisturePct}%</strong> • Rain <strong>${liveWeather.rainMm} mm</strong></div>` : ''}
        </div>

        <div class="glass-panel rounded-2xl p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-display text-base font-bold">Pan-India Cities &amp; Villages Anomaly Registry (${indiaRows.length} Cities)</h3>
            <input id="anomFilterInput" type="text" value="${window._anomFilter || ''}" oninput="window._anomFilter=this.value; renderPageQuick('anomFilterInput')" placeholder="Filter city, state or village..." class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-sky-400" />
          </div>
          ${nearbyVillages.length && liveWeather ? `<div class="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs"><div class="font-semibold mb-1.5">Live Overpass Villages Around ${liveWeather.locationName} (${nearbyVillages.length})</div><div class="flex flex-wrap gap-1.5">${nearbyVillages.map((v) => `<button onclick="selectVillageCoord('${v.name.replace(/'/g, '')}', ${v.lat}, ${v.lng})" class="rounded border border-emerald-200 bg-white px-2 py-0.5 text-[11px] text-emerald-950 hover:bg-emerald-100">${v.name} (${v.distanceKm}km)</button>`).join('')}</div></div>` : ''}
          <div class="max-h-80 overflow-auto">
            <table class="w-full min-w-[720px] text-left text-xs">
              <thead><tr class="border-b border-slate-200 text-slate-500"><th class="pb-2">City &amp; State</th><th class="pb-2">Stress Risk</th><th class="pb-2">Loss &amp; Basin Profile</th><th class="pb-2">Villages (Click to Audit)</th><th class="pb-2 text-right">Action</th></tr></thead>
              <tbody class="divide-y divide-slate-100">${indiaRows.map((sp) => `<tr><td class="py-2"><div class="font-semibold">${sp.name}</div><div class="text-[11px] text-slate-500">${sp.state}</div></td><td class="py-2">${statusPill(sp.stressIndex >= 85 ? 'critical' : sp.stressIndex >= 70 ? 'low' : 'normal', `Stress ${sp.stressIndex}/100`)}</td><td class="py-2 text-slate-600">${sp.summary}</td><td class="py-2"><div class="flex flex-wrap gap-1">${(sp.villages || []).map((v) => `<button onclick="selectVillageCoord('${v.name.replace(/'/g, '')}', ${v.lat}, ${v.lng})" class="rounded border border-emerald-200 bg-emerald-50/70 px-1.5 py-0.5 text-[10px] text-emerald-950 hover:bg-emerald-100">${v.name}</button>`).join('')}</div></td><td class="py-2 text-right"><button onclick="selectVillageCoord('${sp.name.split('(')[0].trim().replace(/'/g, '')}', ${sp.lat}, ${sp.lng})" class="rounded-lg bg-[#0B1D39] px-2.5 py-1 text-[11px] font-semibold text-white">Audit</button></td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>

        <div class="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
          <div>
            <h2 class="font-display text-lg font-bold">Municipal Pipe &amp; NRW Rule Engine</h2>
            <p class="text-xs text-slate-600">Rule-based monitoring of flow spikes (+${state.thresholds.flowSpikePct}%), flow drops (-${state.thresholds.flowDropPct}%), pressure drops (-${state.thresholds.pressureDropPct}%), and NRW loss (&gt;${state.thresholds.unaccountedLossPct}%).</p>
          </div>
          <span class="rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800">${liveWeather ? `${liveWeather.locationName} (${liveWeather.backgroundRegime.toUpperCase()})` : 'Synced'}</span>
        </div>

        <div class="space-y-3">
          ${diags.length === 0 ? `<div class="glass-panel rounded-2xl p-8 text-center text-xs text-slate-500">All connected meters are operating within configured thresholds.</div>` : diags.map((d) => `
            <div class="glass-panel rounded-2xl p-4 ${d.severity === 'critical' ? 'border-rose-300 bg-rose-50/40' : 'border-amber-200 bg-amber-50/30'}">
              <div class="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div class="flex items-center gap-2">${statusPill(d.severity === 'critical' ? 'critical' : 'low', d.category)}<span class="font-mono-data text-xs font-bold text-sky-800">${d.sensorId}</span><span class="text-xs text-slate-500">• ${d.zoneName}</span></div>
                  <h3 class="mt-1 font-display text-base font-bold">${d.headline}</h3>
                </div>
                <div class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-right"><div class="text-[10px] text-slate-500">Observed</div><div class="font-mono-data text-sm font-bold text-rose-700">${d.metricValue}</div></div>
              </div>
              <div class="mt-3 grid grid-cols-1 gap-2 border-t border-slate-200/70 pt-3 text-xs md:grid-cols-2">
                <div><strong>Rule Explanation:</strong> ${d.explanation}</div>
                <div><strong>Recommended Action:</strong> ${d.recommendedAction}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  // ---------------- 7. RESERVOIRS ----------------
  function renderReservoirsPage(main) {
    const W = E.INDIA_WATER_WEALTH;
    const storageCards = (W.nwdpWaterSector || []).filter((x) => x.category === 'Storage & Variability' || x.category === 'Availability');
    const q = (window._resFilter || '').toLowerCase();
    const indiaRows = E.INDIA_WATER_HOTSPOTS.filter((s) => !q || s.name.toLowerCase().includes(q) || s.state.toLowerCase().includes(q) || (s.villages || []).some((v) => v.name.toLowerCase().includes(q)));

    main.innerHTML = `
      <div class="space-y-6 fade-in-panel">
        <div class="glass-panel rounded-2xl p-5 space-y-4">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span class="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">NWDP STORAGE + LIVE OVERPASS + GLOFAS</span>
              <h2 class="mt-1 font-display text-lg font-bold">All-India Reservoir Storage &amp; Village Catchment Monitor</h2>
              <p class="text-xs text-slate-600">NWDP seasonal storage data (<a class="text-sky-700 underline" href="https://nwdp.nwic.gov.in/about/indiawatersector" target="_blank" rel="noopener">nwdp.nwic.gov.in/about/indiawatersector</a>) + real nearby dams &amp; villages across India.</p>
            </div>
            <form onsubmit="searchWeatherLocation(event)" class="flex gap-2">
              <input type="text" placeholder="Search city or village..." class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-sky-400" />
              <button type="submit" class="rounded-xl bg-[#0B1D39] px-3 py-1.5 text-xs font-semibold text-white">Sync Storage</button>
            </form>
          </div>
          <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
            ${storageCards.map((c) => `<div class="rounded-xl border border-sky-200 bg-sky-50/55 p-3 text-xs"><div class="text-[10px] font-bold uppercase text-sky-800">NWDP • ${c.category}</div><div class="mt-0.5 font-display text-base font-bold">${c.headlineMetric}</div><p class="mt-1 text-slate-700">${c.detail}</p></div>`).join('')}
          </div>
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            ${(W.nwdp2026Telemetry || []).map((t) => `<div class="flex items-center justify-between rounded-xl border border-cyan-200 bg-cyan-50/60 px-3.5 py-2 text-xs"><div><div class="font-semibold">${t.station}</div><div class="text-[11px] text-slate-600">${t.agency} • ${t.district}, ${t.state} • ${t.observedAt}</div></div><span class="font-mono-data font-bold text-[#0284C7]">${t.levelM} m</span></div>`).join('')}
          </div>
          ${liveWeather ? `<div class="rounded-xl border border-slate-200 bg-white/80 p-3 text-xs"><strong>Active Location (${liveWeather.locationName}):</strong> ${nearbyReservoirs.length} OSM Dams/Reservoirs (${nearbyReservoirs.slice(0, 4).map((r) => `${r.name} ${r.distanceKm}km`).join(', ') || 'none mapped in 40km'}) • ${nearbyVillages.length} Villages • River Discharge ${liveWeather.riverDischargeM3s} m³/s • Soil Moisture ${liveWeather.soilMoisturePct}%</div>` : ''}
        </div>

        <div class="glass-panel rounded-2xl p-5 space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="font-display text-base font-bold">Pan-India Cities &amp; Villages Storage Directory (${indiaRows.length} Cities)</h3>
            <input id="resFilterInput" type="text" value="${window._resFilter || ''}" oninput="window._resFilter=this.value; renderPageQuick('resFilterInput')" placeholder="Filter city, state or village..." class="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-sky-400" />
          </div>
          <div class="max-h-80 overflow-auto">
            <table class="w-full min-w-[720px] text-left text-xs">
              <thead><tr class="border-b border-slate-200 text-slate-500"><th class="pb-2">City &amp; State</th><th class="pb-2">Basin / Storage Profile</th><th class="pb-2">Demand</th><th class="pb-2">Surrounding Villages (Click to Sync)</th><th class="pb-2 text-right">Action</th></tr></thead>
              <tbody class="divide-y divide-slate-100">${indiaRows.map((sp) => `<tr><td class="py-2"><div class="font-semibold">${sp.name}</div><div class="text-[11px] text-slate-500">${sp.state}</div></td><td class="py-2 text-slate-600">${sp.summary}</td><td class="py-2 font-mono-data font-semibold text-[#0284C7]">${sp.demandMld} MLD</td><td class="py-2"><div class="flex flex-wrap gap-1">${(sp.villages || []).map((v) => `<button onclick="selectVillageCoord('${v.name.replace(/'/g, '')}', ${v.lat}, ${v.lng})" class="rounded border border-emerald-200 bg-emerald-50/70 px-1.5 py-0.5 text-[10px] text-emerald-950 hover:bg-emerald-100">${v.name}</button>`).join('')}</div></td><td class="py-2 text-right"><button onclick="selectVillageCoord('${sp.name.split('(')[0].trim().replace(/'/g, '')}', ${sp.lat}, ${sp.lng})" class="rounded-lg bg-[#0B1D39] px-2.5 py-1 text-[11px] font-semibold text-white">Sync</button></td></tr>`).join('')}</tbody>
            </table>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
        ${state.reservoirs.map((r) => {
          const pct = Math.min(100, Math.max(0, (r.currentLevelLiters / r.totalCapacityLiters) * 100));
          const isLow = pct <= state.thresholds.lowReservoirPct;
          const netDaily = Math.max(r.outflowLpm * 60 * 24 * 0.35, (r.outflowLpm - r.inflowLpm * 0.65) * 60 * 24);
          const days = Math.max(0.4, r.currentLevelLiters / Math.max(1, netDaily));
          const grad = isLow ? 'from-rose-600 to-amber-400' : pct < 60 ? 'from-amber-600 to-cyan-500' : 'from-[#0B1D39] via-[#0284C7] to-[#06B6D4]';

          return `<div class="glass-panel rounded-2xl p-5">
            <div class="flex items-start justify-between gap-2">
              <div><span class="font-mono-data text-xs font-bold text-sky-700">${r.id} • ${r.type}</span><h3 class="mt-1 font-display text-base font-bold">${r.name}</h3></div>
              ${statusPill(isLow ? 'critical' : pct < 60 ? 'low' : 'healthy', isLow ? 'Low Reserve' : pct < 60 ? 'Watch' : 'Optimal')}
            </div>
            <div class="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div class="relative h-52 overflow-hidden rounded-2xl border-2 border-slate-200 bg-slate-100 sm:col-span-5">
                <div class="water-column absolute right-0 bottom-0 left-0 bg-gradient-to-t ${grad}" style="height:${pct}%">
                  <div class="absolute -top-3 left-0 h-4 w-[200%] overflow-hidden opacity-85">
                    <svg class="animate-water-wave h-full w-full" viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="M0,20 C150,40 300,0 450,20 C600,40 750,0 900,20 C1050,40 1200,0 1200,20 L1200,40 L0,40 Z" fill="rgba(255,255,255,0.28)"/></svg>
                  </div>
                </div>
                <div class="absolute inset-0 flex items-center justify-center">
                  <div class="rounded-xl bg-white/85 px-3 py-1.5 text-center shadow-sm"><div class="font-display text-xl font-bold">${pct.toFixed(1)}%</div><div class="text-[10px] text-slate-500">Remaining</div></div>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-3 sm:col-span-7">
                <div class="rounded-xl border border-slate-200 bg-slate-50 p-3"><div class="text-[11px] text-slate-500">Current Level</div><div class="font-mono-data text-sm font-bold">${fmtL(r.currentLevelLiters, true)}</div></div>
                <div class="rounded-xl border border-slate-200 bg-slate-50 p-3"><div class="text-[11px] text-slate-500">Total Capacity</div><div class="font-mono-data text-sm font-bold">${fmtL(r.totalCapacityLiters, true)}</div></div>
                <div class="rounded-xl border border-slate-200 bg-white p-3"><div class="text-[11px] text-slate-500">Inflow Rate</div><div class="font-mono-data text-sm font-bold text-emerald-700">${r.inflowLpm.toLocaleString('en-IN')} L/min</div></div>
                <div class="rounded-xl border border-slate-200 bg-white p-3"><div class="text-[11px] text-slate-500">Outflow Rate</div><div class="font-mono-data text-sm font-bold text-[#0284C7]">${r.outflowLpm.toLocaleString('en-IN')} L/min</div></div>
                <div class="col-span-2 rounded-xl border border-sky-200 bg-sky-50/70 p-3 flex items-center justify-between"><span class="text-xs font-semibold">Estimated Days of Supply</span><span class="font-mono-data text-base font-bold">${days.toFixed(1)} days</span></div>
              </div>
            </div>
          </div>`;
        }).join('')}
        </div>
      </div>
    `;
  }

  // ---------------- 8. CONSUMERS ----------------
  function renderConsumersPage(main) {
    const list = state.consumers
      .filter((c) => {
        if (consumerFilters.category !== 'ALL' && c.category !== consumerFilters.category) return false;
        if (consumerFilters.zone !== 'ALL' && c.zoneId !== consumerFilters.zone) return false;
        if (consumerFilters.search && !(c.consumerId.toLowerCase().includes(consumerFilters.search.toLowerCase()) || c.name.toLowerCase().includes(consumerFilters.search.toLowerCase()))) return false;
        return true;
      })
      .sort((a, b) => {
        const av = a[consumerFilters.sortKey];
        const bv = b[consumerFilters.sortKey];
        if (typeof av === 'number') return consumerFilters.sortAsc ? av - bv : bv - av;
        return consumerFilters.sortAsc ? String(av).localeCompare(String(bv)) : String(bv).localeCompare(String(av));
      });

    main.innerHTML = `
      <div class="space-y-6 fade-in-panel">
        <div class="glass-panel rounded-2xl p-5">
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div><h2 class="font-display text-base font-bold">Municipal Consumer Registry (Fictional Demo Records)</h2><p class="text-xs text-slate-500">Household, Commercial, Industrial, and Institutional connections</p></div>
          </div>
          <div class="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            <input type="text" value="${consumerFilters.search}" oninput="setConsumerFilter('search', this.value)" placeholder="Search consumer ID or name..." class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-400" />
            <select onchange="setConsumerFilter('category', this.value)" class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-400">
              <option value="ALL">All Categories</option>
              ${['Household', 'Commercial', 'Industrial', 'Institutional'].map((cat) => `<option value="${cat}" ${consumerFilters.category === cat ? 'selected' : ''}>${cat}</option>`).join('')}
            </select>
            <select onchange="setConsumerFilter('zone', this.value)" class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-400">
              <option value="ALL">All Supply Zones</option>
              ${state.zones.map((z) => `<option value="${z.id}" ${consumerFilters.zone === z.id ? 'selected' : ''}>${z.name}</option>`).join('')}
            </select>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full min-w-[740px] text-left text-xs">
              <thead><tr class="border-b border-slate-200 text-slate-500">
                <th class="pb-2.5"><button onclick="sortConsumers('consumerId')" class="font-semibold hover:text-[#0B1D39]">Consumer ID ↕</button></th>
                <th class="pb-2.5 font-semibold">Account Name</th>
                <th class="pb-2.5 font-semibold">Supply Zone</th>
                <th class="pb-2.5 font-semibold">Category</th>
                <th class="pb-2.5"><button onclick="sortConsumers('dailyConsumptionLiters')" class="font-semibold hover:text-[#0B1D39]">Daily Usage ↕</button></th>
                <th class="pb-2.5"><button onclick="sortConsumers('monthlyConsumptionLiters')" class="font-semibold hover:text-[#0B1D39]">Monthly Usage ↕</button></th>
              </tr></thead>
              <tbody class="divide-y divide-slate-100">
                ${list.map((c) => `<tr class="hover:bg-slate-50/80">
                  <td class="py-2.5 font-mono-data font-bold text-[#0284C7]">${c.consumerId}</td>
                  <td class="py-2.5 font-medium">${c.name}</td>
                  <td class="py-2.5 text-slate-600">${c.zoneName}</td>
                  <td class="py-2.5"><span class="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px]">${c.category}</span></td>
                  <td class="py-2.5 font-mono-data font-semibold">${fmtL(c.dailyConsumptionLiters)}</td>
                  <td class="py-2.5 font-mono-data">${fmtL(c.monthlyConsumptionLiters)}</td>
                </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;
  }

  // ---------------- 9. ALERTS ----------------
  function renderAlertsPage(main) {
    const list = state.alerts.filter((a) => {
      if (alertFilters.severity !== 'ALL' && a.severity !== alertFilters.severity) return false;
      if (alertFilters.onlyUnack && a.acknowledged) return false;
      return true;
    });

    main.innerHTML = `
      <div class="space-y-6 fade-in-panel">
        <div class="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
          <div><h2 class="font-display text-lg font-bold">Municipal Alert &amp; Notification Centre</h2><p class="text-xs text-slate-600">Review and acknowledge Critical, Warning, and Information notifications</p></div>
          <button onclick="ackAllAlerts()" class="rounded-xl bg-[#0B1D39] px-3.5 py-2 text-xs font-semibold text-white">Acknowledge All</button>
        </div>
        <div class="glass-panel flex flex-wrap gap-3 rounded-2xl p-4 text-xs">
          <select onchange="setAlertFilter('severity', this.value)" class="rounded-xl border border-slate-200 bg-white px-3 py-2">
            <option value="ALL">All Severity Levels</option>
            <option value="critical" ${alertFilters.severity === 'critical' ? 'selected' : ''}>Critical</option>
            <option value="warning" ${alertFilters.severity === 'warning' ? 'selected' : ''}>Warning</option>
            <option value="info" ${alertFilters.severity === 'info' ? 'selected' : ''}>Information</option>
          </select>
          <label class="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2"><input type="checkbox" ${alertFilters.onlyUnack ? 'checked' : ''} onchange="setAlertFilter('onlyUnack', this.checked)" /> Unacknowledged only</label>
        </div>
        <div class="space-y-3">
          ${list.map((a) => `<div class="glass-panel flex flex-wrap items-start justify-between gap-3 rounded-2xl p-4 ${a.acknowledged ? 'opacity-75' : 'border-l-4 border-l-[#0284C7]'}">
            <div>
              <div class="flex items-center gap-2">
                ${statusPill(a.severity === 'critical' ? 'critical' : a.severity === 'warning' ? 'low' : 'normal', a.severity === 'info' ? 'Information' : a.severity.toUpperCase())}
                <span class="text-xs text-slate-500">${a.zoneName || 'City-Wide'}</span>
              </div>
              <h3 class="mt-1 font-display text-sm font-bold">${a.title}</h3>
              <p class="mt-1 text-xs text-slate-600">${a.message}</p>
            </div>
            ${!a.acknowledged ? `<button onclick="ackAlert('${a.id}')" class="rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-800">Acknowledge</button>` : `<span class="text-xs font-medium text-emerald-700">Acknowledged</span>`}
          </div>`).join('')}
        </div>
      </div>
    `;
  }

  // ---------------- 10. REPORTS ----------------
  function renderReportsPage(main) {
    main.innerHTML = `
      <div class="space-y-6 fade-in-panel">
        <div class="glass-panel no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
          <div><h2 class="font-display text-lg font-bold">Municipal Reports &amp; Water Audit Analytics</h2><p class="text-xs text-slate-600">Export CSV datasets or print formatted reports for Butibori Nagar Parishad</p></div>
          <div class="flex flex-wrap gap-2">
            <button onclick="exportDailyCsv()" class="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-sky-300">Export Daily CSV</button>
            <button onclick="exportZoneCsv()" class="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-sky-300">Export Zone CSV</button>
            <button onclick="window.print()" class="rounded-xl bg-[#0B1D39] px-3.5 py-2 text-xs font-semibold text-white">Print Report</button>
          </div>
        </div>
        <div class="glass-panel rounded-2xl p-5">
          <h3 class="mb-4 font-display text-base font-bold">Monthly Zone-Wise Supply vs Consumption (30-Day Projection)</h3>
          <div class="h-72"><canvas id="reportsMonthlyChart"></canvas></div>
        </div>
      </div>
    `;

    activeCharts.push(
      new Chart(document.getElementById('reportsMonthlyChart'), {
        type: 'bar',
        data: {
          labels: state.zones.map((z) => z.code),
          datasets: [
            { label: '30d Supply (ML)', data: state.zones.map((z) => Number(((z.currentSupplyLiters * 30) / 1e6).toFixed(1))), backgroundColor: '#0284C7', borderRadius: 4 },
            { label: '30d Demand (ML)', data: state.zones.map((z) => Number(((z.currentDemandLiters * 30) / 1e6).toFixed(1))), backgroundColor: '#0B1D39', borderRadius: 4 },
          ],
        },
        options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } },
      })
    );
  }

  // ---------------- 11. ADMINISTRATION ----------------
  function renderAdminPage(main) {
    main.innerHTML = `
      <div class="space-y-6 fade-in-panel">
        <div class="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
          <div><h2 class="font-display text-lg font-bold">System Administration &amp; Threshold Governance</h2><p class="text-xs text-slate-600">Configure zone priorities, alert rules, forecast horizon, and reset LocalStorage demo state</p></div>
          <button onclick="resetAllDemoData()" class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100">Reset All Demo Data</button>
        </div>

        <div class="grid grid-cols-1 gap-5 xl:grid-cols-2">
          <div class="glass-panel space-y-4 rounded-2xl p-5">
            <h3 class="font-display text-base font-bold">Anomaly Alert Thresholds</h3>
            ${[
              ['flowSpikePct', 'Flow Spike Limit (%)', 10, 45],
              ['flowDropPct', 'Flow Drop Limit (%)', 10, 45],
              ['pressureDropPct', 'Pressure Drop Limit (%)', 8, 40],
              ['unaccountedLossPct', 'NRW Loss Limit (%)', 5, 25],
              ['lowReservoirPct', 'Low Reservoir Alert (%)', 20, 65],
            ].map(([k, lbl, min, max]) => `
              <div>
                <div class="flex justify-between text-xs font-medium"><span>${lbl}</span><span class="font-mono-data font-bold text-[#0284C7]">${state.thresholds[k]}%</span></div>
                <input type="range" min="${min}" max="${max}" value="${state.thresholds[k]}" onchange="updateThreshold('${k}', Number(this.value))" class="mt-1 w-full accent-[#0284C7]" />
              </div>
            `).join('')}
          </div>

          <div class="glass-panel space-y-3 rounded-2xl p-5">
            <h3 class="font-display text-base font-bold">Zone Base Demands &amp; Priorities</h3>
            ${state.zones.map((z) => `
              <div class="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <div class="flex justify-between font-bold"><span>${z.name}</span><span class="font-mono-data text-[#0284C7]">${fmtL(z.baseDemandLiters, true)}</span></div>
                <div class="mt-2 grid grid-cols-2 gap-3">
                  <input type="range" min="600000" max="4500000" step="50000" value="${z.baseDemandLiters}" onchange="setZoneDemand('${z.id}', Number(this.value))" class="w-full accent-[#0284C7]" />
                  <input type="range" min="10" max="100" step="2" value="${z.priorityWeight}" onchange="setZonePriority('${z.id}', Number(this.value))" class="w-full accent-[#0B1D39]" />
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // ---------------- ACTIONS ----------------
  window.navigateTo = function (id) {
    activeSection = id;
    window.toggleMobileMenu(false);
    render();
  };

  window.toggleMobileMenu = function (open) {
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('mobileBackdrop');
    if (open) {
      sb.classList.remove('-translate-x-full');
      bd.classList.remove('hidden');
    } else {
      sb.classList.add('-translate-x-full');
      bd.classList.add('hidden');
    }
  };

  window.toggleLiveTelemetry = function () {
    state.liveTelemetryRunning = !state.liveTelemetryRunning;
    saveState();
    render();
  };

  window.searchWeatherLocation = async function (e) {
    if (e && e.preventDefault) e.preventDefault();
    const formInput = e && e.target ? e.target.querySelector('input') : null;
    const inp = formInput || document.getElementById('weatherLocationInput') || document.getElementById('mapWeatherLocationInput');
    if (inp && inp.value.trim()) {
      await geocodeAndFetchWeather(inp.value.trim());
    }
  };

  window.refreshLiveWeather = async function () {
    await fetchWeatherForCoords(savedWeatherLoc);
  };

  window.resetAllDemoData = function () {
    state = E.createInitialState();
    saveState();
    render();
  };

  window.ackAlert = function (id) {
    state.alerts = state.alerts.map((a) => (a.id === id ? { ...a, acknowledged: true } : a));
    saveState();
    render();
  };

  window.ackAllAlerts = function () {
    state.alerts = state.alerts.map((a) => ({ ...a, acknowledged: true }));
    saveState();
    render();
  };

  window.toggleSensor = function (sensorId) {
    state.sensors = state.sensors.map((s) => {
      if (s.sensorId !== sensorId) return s;
      const next = s.connectionStatus === 'disconnected' ? 'online' : 'disconnected';
      return { ...s, connectionStatus: next, flowRateLpm: next === 'online' ? s.baselineFlowLpm : 0, pressureBar: next === 'online' ? s.baselinePressureBar : 0, lastUpdated: new Date().toISOString() };
    });
    saveState();
    render();
  };

  window.setFlowFilter = function (k, v) { flowFilters[k] = v; render(); };
  window.setConsumerFilter = function (k, v) { consumerFilters[k] = v; render(); };
  window.sortConsumers = function (k) {
    if (consumerFilters.sortKey === k) consumerFilters.sortAsc = !consumerFilters.sortAsc;
    else { consumerFilters.sortKey = k; consumerFilters.sortAsc = false; }
    render();
  };
  window.setAlertFilter = function (k, v) { alertFilters[k] = v; render(); };
  window.set3DScope = function (s) { map3dScope = s; render(); };
  window.set3DTheme = function (t) { map3dTheme = t; render(); };
  window.set3DOpacity = function (o) { map3dOpacity = o; render(); };
  window.toggle3DLabels = function () { map3dShowLabels = !map3dShowLabels; render(); };
  window.toggle3DStates = function () { map3dShowStates = !map3dShowStates; render(); };
  window.toggle3DVillages = function () { map3dShowVillages = !map3dShowVillages; render(); };
  window.setLanguage = function (code) {
    currentLang = code || 'en';
    try { localStorage.setItem('aquacity_language', currentLang); } catch (_) {}
    render();
  };
  window.selectVillageCoord = function (name, lat, lng) {
    fetchWeatherForCoords({ locationName: name, adminRegion: map3dSelectedStateName, country: 'India', lat: Number(lat), lng: Number(lng) });
  };
  window.renderPageQuick = function (focusId) {
    render();
    if (focusId) {
      const el = document.getElementById(focusId);
      if (el) { el.focus(); const len = el.value.length; el.setSelectionRange(len, len); }
    }
  };
  window.spinMap360 = function () { map3dSpinRemaining = Math.PI * 2; };
  window.toggle3DRotate = function () {
    map3dAutoRotate = !map3dAutoRotate;
    if (map3dControlsRef) map3dControlsRef.autoRotate = map3dAutoRotate;
    const btn = document.getElementById('rotate3dBtn');
    if (btn) {
      btn.textContent = map3dAutoRotate ? 'Rotating 3D' : 'Paused Spin';
      btn.className = `rounded-lg border px-2 py-1 font-medium ${map3dAutoRotate ? 'border-sky-300 bg-sky-50 text-sky-800' : 'border-slate-200 bg-white text-slate-600'}`;
    }
  };
  window.select3DZone = function (id) { map3dSelectedZoneId = id; render(); };
  window.select3DHotspot = function (id) {
    const found = E.INDIA_WATER_HOTSPOTS.find((h) => h.id === id);
    if (found) {
      map3dSelectedHotspot = found;
      fetchWeatherForCoords({
        locationName: found.name.split('(')[0].trim(),
        adminRegion: found.state,
        country: 'India',
        lat: found.lat,
        lng: found.lng,
      });
      if (found.isPrimaryDemo) map3dScope = 'butibori';
      render();
    }
  };
  window.set3DEngine = function (eng) {
    if (eng === 'google_3d' && !googleMapsKey.trim()) {
      googleMapsNotice = 'Paste your Google Maps Demo Key from mapsplatform.google.com/intl/en_in/maps-demo-key/ and click Activate Google 3D.';
      render();
      return;
    }
    googleMapsNotice = '';
    map3dEngine = eng;
    localStorage.setItem('aquacity_3d_engine', eng);
    render();
  };
  window.applyGoogleKey = function (e) {
    e.preventDefault();
    const inp = document.getElementById('googleKeyInput');
    const val = inp ? inp.value.trim() : '';
    if (!val) { googleMapsNotice = 'Enter a valid Google Maps Demo Key.'; render(); return; }
    googleMapsKey = val;
    localStorage.setItem('aquacity_google_maps_key', val);
    map3dEngine = 'google_3d';
    localStorage.setItem('aquacity_3d_engine', 'google_3d');
    googleMapsNotice = '';
    render();
  };
  window.updateForecast = function (k, v) { state.forecastSettings[k] = v; saveState(); render(); };
  window.setZonePriority = function (id, val) { state.zones = state.zones.map((z) => (z.id === id ? { ...z, priorityWeight: val } : z)); saveState(); render(); };
  window.setZoneDemand = function (id, val) { state.zones = state.zones.map((z) => (z.id === id ? { ...z, baseDemandLiters: val, currentDemandLiters: state.simulationActive && z.id === 'SEC-GUMGAON' ? Math.round(val * 1.32) : val } : z)); saveState(); render(); };
  window.setManualAlloc = function (id, val) { state.zones = state.zones.map((z) => (z.id === id ? { ...z, manualAllocationLiters: val } : z)); saveState(); render(); };
  window.clearManualAllocations = function () { state.zones = state.zones.map((z) => ({ ...z, manualAllocationLiters: null })); saveState(); render(); };
  window.updateThreshold = function (k, val) { state.thresholds[k] = val; saveState(); render(); };

  function downloadCsv(filename, rows) {
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  window.exportDailyCsv = function () {
    downloadCsv('aquacity-butibori-daily-report.csv', [
      ['Date', 'Day', 'Supplied (L)', 'Demand (L)', 'Temp (C)', 'Loss (%)'],
      ...state.historicalDays.map((d) => [d.date, d.dayLabel, d.suppliedLiters, d.demandLiters, d.avgTempC, d.lossPct]),
    ]);
  };

  window.exportZoneCsv = function () {
    downloadCsv('aquacity-butibori-zone-report.csv', [
      ['Zone ID', 'Name', 'Supply (L)', 'Demand (L)', 'Loss (%)', 'Status'],
      ...state.zones.map((z) => [z.id, z.name, z.currentSupplyLiters, z.currentDemandLiters, z.distributionLossPct, z.status]),
    ]);
  };

  // ---------------- DYNAMIC ATMOSPHERIC BACKDROP ENGINE ----------------
  let currentBackdropSig = null;
  let backdropRaf = 0;

  function syncBackdrop(level, weather) {
    const rainMm = weather && typeof weather.rainMm === 'number' ? weather.rainMm : (level === 'high' ? 8.5 : 0);
    const precipMm = weather && typeof weather.precipitationMm === 'number' ? weather.precipitationMm : (level === 'high' ? 9.5 : 0);
    const windKmh = weather && typeof weather.windKmh === 'number' ? weather.windKmh : (level === 'high' ? 24 : level === 'low' ? 16 : 11);
    const discharge = weather && typeof weather.riverDischargeM3s === 'number' ? weather.riverDischargeM3s : (level === 'high' ? 185 : level === 'low' ? 28 : 92);
    const dischargeMean = Math.max(1, weather && typeof weather.riverDischargeMeanM3s === 'number' ? weather.riverDischargeMeanM3s : 95);
    const soilMoisture = weather && typeof weather.soilMoisturePct === 'number' ? weather.soilMoisturePct : (level === 'high' ? 78 : level === 'low' ? 22 : 52);
    const tempC = weather && typeof weather.temperatureC === 'number' ? weather.temperatureC : (level === 'low' ? 40 : level === 'high' ? 24 : 29);
    const weatherCode = weather && typeof weather.weatherCode === 'number' ? weather.weatherCode : (level === 'high' ? 65 : level === 'low' ? 0 : 2);

    const rainIntensity = Math.min(1, Math.max(0, (rainMm + precipMm * 0.45) / 15));
    const windFactor = Math.min(1, Math.max(0.08, windKmh / 48));
    const dischargeRatio = Math.min(2.4, Math.max(0.25, discharge / dischargeMean));
    const floodHeightPct = Math.round(Math.min(36, Math.max(20, 17 + dischargeRatio * 6.5 + (soilMoisture / 100) * 5.5)));
    const hazeOpacity = Math.min(0.82, Math.max(0.28, (tempC - 26) / 18));
    const hasThunderstorm = weatherCode >= 95;
    const hasLightRain = rainMm > 0.25 || precipMm > 0.25;

    const sig = `${level}|${weather ? weather.locationName : 'default'}|${floodHeightPct}|${Math.round(rainIntensity * 10)}|${Math.round(windFactor * 10)}|${Math.round(tempC)}|${hasThunderstorm}`;
    if (currentBackdropSig === sig) return;
    currentBackdropSig = sig;

    const sky = document.getElementById('backdropSky');
    const horizon = document.getElementById('backdropHorizon');
    const canvas = document.getElementById('backdropCanvas');
    if (!sky || !horizon || !canvas) return;

    if (backdropRaf) { cancelAnimationFrame(backdropRaf); backdropRaf = 0; }

    if (level === 'high') {
      const horizonBottom = Math.max(12, floodHeightPct - 8);
      sky.className = 'absolute inset-0 bg-gradient-to-b from-[#0A2236] via-[#134A66] to-[#071D2F] transition-all duration-700';
      horizon.innerHTML = `
        <div class="animate-mist-drift absolute inset-x-0 top-8 h-56 bg-gradient-to-r from-cyan-400/12 via-sky-200/15 to-teal-400/10 blur-3xl"></div>
        <svg class="absolute right-0 left-0 h-56 w-full opacity-30 transition-all duration-700" style="bottom:${horizonBottom}%" viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path d="M0,240 L0,152 L55,152 L88,128 L122,152 L146,152 L146,108 L174,108 L174,158 L235,158 L235,105 L286,105 L286,170 L345,170 L345,52 L405,52 L405,155 L468,155 L468,90 L525,90 L525,140 L592,140 L592,38 L658,38 L658,132 L724,132 L724,78 L788,78 L788,156 L860,156 L860,64 L924,64 L924,138 L995,138 L995,98 L1065,98 L1065,165 L1120,165 L1120,92 L1175,92 L1175,158 L1235,158 L1268,130 L1305,158 L1358,158 L1390,134 L1440,156 L1440,240 Z" fill="#041524" />
          <rect x="1132" y="66" width="32" height="22" rx="3" fill="#041524" />
          <line x1="1138" y1="88" x2="1138" y2="122" stroke="#041524" stroke-width="4" />
          <line x1="1158" y1="88" x2="1158" y2="122" stroke="#041524" stroke-width="4" />
        </svg>
        <div class="absolute right-0 bottom-0 left-0 overflow-hidden bg-gradient-to-t from-[#06283D]/95 via-[#0E5E75]/80 to-[#22D3EE]/30 transition-all duration-700" style="height:${floodHeightPct}%">
          <div class="absolute -top-5 left-0 h-9 w-[200%]">
            <svg class="animate-water-wave h-full w-full" viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="M0,20 C150,40 300,0 450,20 C600,40 750,0 900,20 C1050,40 1200,0 1200,20 L1200,40 L0,40 Z" fill="rgba(34,211,238,0.34)"/></svg>
          </div>
          <div class="absolute -top-3 left-0 h-8 w-[200%]">
            <svg class="animate-water-wave-slow h-full w-full" viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="M0,22 C160,4 320,38 480,20 C640,4 800,38 960,20 C1100,6 1200,26 1200,22 L1200,40 L0,40 Z" fill="rgba(14,116,144,0.45)"/></svg>
          </div>
        </div>`;
    } else if (level === 'low') {
      sky.className = 'absolute inset-0 bg-gradient-to-b from-[#FDE6C4] via-[#F4C28E] to-[#9A3412]/80 transition-all duration-700';
      horizon.innerHTML = `
        <div class="animate-haze-pulse absolute inset-x-0 bottom-[22%] h-44 bg-gradient-to-t from-amber-500/30 via-orange-400/20 to-transparent blur-2xl" style="opacity:${hazeOpacity.toFixed(2)}"></div>
        <svg class="absolute right-0 bottom-0 left-0 h-56 w-full opacity-35" viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path d="M0,240 L0,148 L48,148 L72,126 L98,148 L115,148 L115,82 L175,92 L175,166 L248,166 L262,138 L315,138 L315,180 L410,180 L445,158 L510,175 L615,175 L645,148 L720,165 L845,165 L872,96 L945,108 L945,172 L1035,172 L1065,126 L1128,126 L1128,168 L1225,168 L1245,98 L1315,86 L1315,162 L1372,140 L1412,158 L1440,158 L1440,240 Z" fill="#431407" />
          <path d="M0,210 Q360,188 720,206 T1440,198 L1440,240 L0,240 Z" fill="#290D05" fill-opacity="0.65" />
        </svg>`;
    } else {
      sky.className = 'absolute inset-0 bg-gradient-to-b from-[#E3F3FF] via-[#ECF9F4] to-[#D2F2E1] transition-all duration-700';
      horizon.innerHTML = `
        <div class="animate-mist-drift absolute top-12 left-[8%] h-24 w-72 rounded-full bg-white/70 blur-xl"></div>
        <div class="animate-mist-drift absolute top-20 right-[12%] h-28 w-80 rounded-full bg-white/65 blur-xl"></div>
        <svg class="animate-canopy-sway absolute right-0 bottom-0 left-0 h-60 w-full opacity-60" viewBox="0 0 1440 240" preserveAspectRatio="none">
          <path d="M0,185 Q240,128 480,168 T960,158 T1440,178 L1440,240 L0,240 Z" fill="#86EFAC" />
          <path d="M0,202 Q320,156 640,188 T1220,174 L1440,194 L1440,240 L0,240 Z" fill="#34D399" fill-opacity="0.45" />
          <path d="M210,182 L210,154 L236,154 L236,182 M248,182 L248,142 L276,142 L276,182 M1090,178 L1116,158 L1144,178 M1158,178 L1182,160 L1208,178" fill="#059669" fill-opacity="0.22" />
          <circle cx="95" cy="148" r="54" fill="#10B981" fill-opacity="0.34" />
          <circle cx="155" cy="160" r="42" fill="#059669" fill-opacity="0.28" />
          <circle cx="1310" cy="154" r="52" fill="#10B981" fill-opacity="0.34" />
          <circle cx="1375" cy="166" r="38" fill="#059669" fill-opacity="0.26" />
        </svg>
        <div class="absolute right-0 bottom-0 left-0 h-[12%] overflow-hidden bg-gradient-to-t from-[#0EA5E9]/26 via-[#38BDF8]/18 to-transparent">
          <div class="absolute -top-3 left-0 h-6 w-[200%]">
            <svg class="animate-water-wave-slow h-full w-full" viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="M0,20 C180,35 320,5 500,20 C680,35 840,5 1020,20 C1120,28 1200,15 1200,20 L1200,40 L0,40 Z" fill="rgba(14,165,233,0.25)"/></svg>
          </div>
        </div>`;
    }

    const ctx = canvas.getContext('2d');
    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const rainCount = level === 'high' ? Math.round(85 + rainIntensity * 125) : (level === 'moderate' && hasLightRain ? Math.round(28 + rainIntensity * 55) : 0);
    const moteCount = level === 'high' ? 0 : (level === 'low' ? Math.round(38 + windFactor * 36 + Math.max(0, 60 - soilMoisture) * 0.4) : Math.round(28 + windFactor * 16));
    const windSlant = -1.1 - windFactor * 3.2;

    const rainDrops = Array.from({ length: rainCount }, () => ({
      x: Math.random() * (w + 120),
      y: Math.random() * h,
      vx: windSlant,
      vy: (level === 'high' ? 11.5 : 8.5) + rainIntensity * 6 + Math.random() * 5,
      size: 1 + Math.random() * 0.8,
      a: (level === 'high' ? 0.16 : 0.11) + Math.random() * 0.24,
      len: (level === 'high' ? 15 : 10) + rainIntensity * 14 + Math.random() * 10,
    }));

    const motes = Array.from({ length: moteCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: level === 'low' ? 0.45 + windFactor * 1.4 + Math.random() * 0.55 : 0.2 + windFactor * 0.55 + Math.random() * 0.3,
      vy: level === 'low' ? -0.25 - Math.random() * 0.45 : -0.1 + Math.random() * 0.24,
      r: level === 'low' ? 1.5 + Math.random() * 2.4 : 1.8 + Math.random() * 2.6,
      a: level === 'low' ? 0.15 + Math.random() * 0.26 : 0.14 + Math.random() * 0.22,
      phase: Math.random() * Math.PI * 2,
    }));

    const ripples = [];
    let t = 0;

    const frame = () => {
      backdropRaf = requestAnimationFrame(frame);
      t += 0.022;
      if (canvas.width !== window.innerWidth || canvas.height !== window.innerHeight) {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
      }
      ctx.clearRect(0, 0, w, h);
      const waterlineY = h * (1 - floodHeightPct / 100);

      if (rainDrops.length > 0) {
        ctx.lineCap = 'round';
        for (const p of rainDrops) {
          ctx.strokeStyle = level === 'high' ? `rgba(186,230,253,${p.a})` : `rgba(56,189,248,${p.a})`;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.vx * 1.45, p.y + p.len);
          ctx.stroke();
          p.x += p.vx; p.y += p.vy;
          if (level === 'high' && p.y >= waterlineY && p.y - p.vy < waterlineY && ripples.length < 28 && Math.random() < 0.28) {
            ripples.push({ x: p.x, y: waterlineY + Math.random() * 14, r: 2, maxR: 12 + rainIntensity * 14, a: 0.34 });
          }
          if (p.y > h + 10) { p.y = -24; p.x = Math.random() * (w + 140); }
          if (p.x < -40) p.x = w + 40;
        }
      }

      if (level === 'high') {
        for (let i = ripples.length - 1; i >= 0; i--) {
          const rp = ripples[i];
          ctx.strokeStyle = `rgba(165,243,252,${rp.a})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.28, 0, 0, Math.PI * 2);
          ctx.stroke();
          rp.r += 0.55; rp.a *= 0.93;
          if (rp.r >= rp.maxR || rp.a < 0.03) ripples.splice(i, 1);
        }
        const bandCount = Math.round(12 + dischargeRatio * 6);
        const speed = 7 + dischargeRatio * 5;
        for (let i = 0; i < bandCount; i++) {
          const ry = waterlineY + ((i * 21 + t * speed) % (h - waterlineY));
          const rx = ((i * 193 + Math.sin(t + i) * 44) % w + w) % w;
          ctx.fillStyle = 'rgba(103,232,249,0.11)';
          ctx.fillRect(rx, ry, 44 + (i % 4) * 20, 2);
        }
        if (hasThunderstorm) {
          const flashCycle = (Math.sin(t * 1.9) + Math.sin(t * 4.7)) * 0.5;
          if (flashCycle > 0.92) {
            ctx.fillStyle = `rgba(224,242,254,${Math.min(0.14, (flashCycle - 0.92) * 1.6)})`;
            ctx.fillRect(0, 0, w, waterlineY);
          }
        }
      } else if (level === 'low') {
        for (const p of motes) {
          const drift = Math.sin(t + p.phase) * 0.22;
          ctx.fillStyle = `rgba(245,158,11,${p.a})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          p.x += p.vx; p.y += p.vy + drift;
          if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10;
        }
        if (tempC >= 31) {
          ctx.strokeStyle = `rgba(251,191,36,${Math.min(0.12, 0.04 + (tempC - 31) * 0.006)})`;
          ctx.lineWidth = 1.4;
          for (let i = 0; i < 6; i++) {
            const baseY = h * (0.74 + i * 0.036);
            ctx.beginPath();
            for (let x = 0; x <= w; x += 48) {
              const wy = baseY + Math.sin(x * 0.012 + t * 2.1 + i) * 3.5;
              if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
            }
            ctx.stroke();
          }
        }
      } else {
        for (const p of motes) {
          const sway = Math.sin(t * 0.9 + p.phase) * 0.25;
          ctx.fillStyle = `rgba(16,185,129,${p.a})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
          p.x += p.vx; p.y += p.vy + sway;
          if (p.x > w + 10) p.x = -10;
          if (p.y < -10) p.y = h + 10;
          if (p.y > h + 10) p.y = -10;
        }
        const riverTop = h * 0.85;
        const sparkleCount = Math.round(10 + dischargeRatio * 8);
        for (let i = 0; i < sparkleCount; i++) {
          const rx = ((i * 157 + t * (22 + dischargeRatio * 14)) % w + w) % w;
          const ry = riverTop + ((i * 19) % (h * 0.12));
          ctx.fillStyle = 'rgba(56,189,248,0.16)';
          ctx.fillRect(rx, ry, 28 + (i % 3) * 14, 1.8);
        }
      }
    };
    frame();
  }

  // Live 3-second telemetry simulation tick
  function recordTickSample() {
    const total = Math.round(state.sensors.reduce((a, s) => a + s.flowRateLpm, 0));
    liveHistory.push({ time: fmtTime(state.lastTickAt), total });
    if (liveHistory.length > 16) liveHistory.shift();
  }

  recordTickSample();
  render();
  fetchWeatherForCoords(savedWeatherLoc);
  window.setInterval(() => {
    fetchWeatherForCoords(savedWeatherLoc);
  }, 5 * 60 * 1000);

  window.setInterval(() => {
    if (!state.liveTelemetryRunning) return;
    state.tickCount += 1;
    state.lastTickAt = new Date().toISOString();
    state.sensors = state.sensors.map((s, idx) => {
      if (s.connectionStatus === 'disconnected') return s;
      const wave = Math.sin((state.tickCount + idx * 1.5) * 0.65) * 0.025;
      const targetFlow = state.simulationLevel === 'high'
        ? s.baselineFlowLpm * 1.24
        : state.simulationActive || state.simulationLevel === 'low'
        ? s.zoneId === 'SEC-GUMGAON' || s.pipelineId === 'PIPE-03' ? s.baselineFlowLpm * 1.3 : s.baselineFlowLpm * 0.82
        : s.baselineFlowLpm;
      const nextFlow = Number((targetFlow * (1 + wave)).toFixed(1));
      return {
        ...s,
        flowRateLpm: nextFlow,
        totalSuppliedLiters: s.totalSuppliedLiters + Math.round(nextFlow * 0.25),
        lastUpdated: state.lastTickAt,
      };
    });
    recordTickSample();
    saveState();
    // Avoid jarring map reload during tick unless on dashboard/flow/reservoirs
    if (activeSection === 'dashboard' || activeSection === 'flow' || activeSection === 'reservoirs') {
      render();
    } else {
      renderSidebarAndChrome();
    }
  }, 3000);
})();
