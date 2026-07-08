(() => {
  "use strict";

  const places = {
    greece: {
      center: [22.1, 39.1],
      zoom: 6.35,
      pitch: 55,
      bearing: -12,
      duration: 1800
    },
    olympus: {
      center: [22.358, 40.085],
      zoom: 11.2,
      pitch: 72,
      bearing: -28,
      duration: 2200
    },
    athens: {
      center: [23.7275, 37.9838],
      zoom: 11.4,
      pitch: 62,
      bearing: 20,
      duration: 2000
    },
    crete: {
      center: [24.86, 35.24],
      zoom: 8.5,
      pitch: 66,
      bearing: -18,
      duration: 2100
    }
  };

  const loading = document.getElementById("loading");
  const errorBox = document.getElementById("errorBox");
  const panel = document.getElementById("panel");
  const panelToggle = document.getElementById("panelToggle");
  const panelClose = document.getElementById("panelClose");
  const view3d = document.getElementById("view3d");
  const view2d = document.getElementById("view2d");
  const northUp = document.getElementById("northUp");
  const locateMe = document.getElementById("locateMe");
  const terrainRange = document.getElementById("terrainRange");
  const terrainValue = document.getElementById("terrainValue");
  const latValue = document.getElementById("latValue");
  const lonValue = document.getElementById("lonValue");
  const elevationValue = document.getElementById("elevationValue");

  if (!window.maplibregl) {
    loading.classList.add("hidden");
    errorBox.hidden = false;
    return;
  }

  const map = new maplibregl.Map({
    container: "map",
    center: places.greece.center,
    zoom: places.greece.zoom,
    pitch: places.greece.pitch,
    bearing: places.greece.bearing,
    maxPitch: 85,
    antialias: true,
    attributionControl: false,
    hash: true,
    style: {
      version: 8,
      sources: {
        osm: {
          type: "raster",
          tiles: [
            "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          ],
          tileSize: 256,
          maxzoom: 19,
          attribution: "© OpenStreetMap contributors"
        },
        terrainSource: {
          type: "raster-dem",
          url: "https://tiles.mapterhorn.com/tilejson.json",
          tileSize: 512
        },
        hillshadeSource: {
          type: "raster-dem",
          url: "https://tiles.mapterhorn.com/tilejson.json",
          tileSize: 512
        }
      },
      layers: [
        {
          id: "osm",
          type: "raster",
          source: "osm"
        },
        {
          id: "hillshade",
          type: "hillshade",
          source: "hillshadeSource",
          paint: {
            "hillshade-shadow-color": "#172536",
            "hillshade-highlight-color": "#d9e8d0",
            "hillshade-accent-color": "#617083",
            "hillshade-exaggeration": 0.45
          }
        }
      ],
      terrain: {
        source: "terrainSource",
        exaggeration: 1.4
      },
      sky: {
        "sky-color": "#8cc8ed",
        "horizon-color": "#e4f2f8",
        "fog-color": "#d9edf6",
        "sky-horizon-blend": 0.45,
        "horizon-fog-blend": 0.22,
        "fog-ground-blend": 0.65,
        "atmosphere-blend": 0.75
      }
    }
  });

  map.addControl(
    new maplibregl.NavigationControl({
      visualizePitch: true,
      showZoom: true,
      showCompass: true
    }),
    "top-right"
  );

  map.addControl(
    new maplibregl.AttributionControl({ compact: true }),
    "bottom-right"
  );

  map.addControl(
    new maplibregl.ScaleControl({
      maxWidth: 120,
      unit: "metric"
    }),
    "bottom-right"
  );

  function setLoadingDone() {
    loading.classList.add("hidden");
  }

  function setMode(is3d) {
    view3d.classList.toggle("active", is3d);
    view2d.classList.toggle("active", !is3d);

    map.easeTo({
      pitch: is3d ? 65 : 0,
      duration: 900
    });
  }

  function updateTerrain(exaggeration) {
    const value = Number(exaggeration);
    terrainValue.value = `${value.toFixed(1)}×`;
    map.setTerrain({
      source: "terrainSource",
      exaggeration: value
    });
  }

  function updateLocationInfo(lngLat) {
    if (!lngLat) return;

    latValue.textContent = lngLat.lat.toFixed(5);
    lonValue.textContent = lngLat.lng.toFixed(5);

    const elevation = map.queryTerrainElevation(lngLat, { exaggerated: false });
    elevationValue.textContent = Number.isFinite(elevation)
      ? `${Math.round(elevation)} m`
      : "—";
  }

  function selectPlace(name) {
    const place = places[name];
    if (!place) return;

    document.querySelectorAll(".place-btn").forEach((button) => {
      button.classList.toggle("active", button.dataset.place === name);
    });

    view3d.classList.add("active");
    view2d.classList.remove("active");

    map.flyTo({
      center: place.center,
      zoom: place.zoom,
      pitch: place.pitch,
      bearing: place.bearing,
      duration: place.duration,
      essential: true
    });

    if (window.innerWidth <= 700) {
      panel.classList.add("closed");
    }
  }

  panelToggle.addEventListener("click", () => {
    panel.classList.toggle("closed");
  });

  panelClose.addEventListener("click", () => {
    panel.classList.add("closed");
  });

  document.querySelectorAll(".place-btn").forEach((button) => {
    button.addEventListener("click", () => selectPlace(button.dataset.place));
  });

  view3d.addEventListener("click", () => setMode(true));
  view2d.addEventListener("click", () => setMode(false));

  northUp.addEventListener("click", () => {
    map.easeTo({
      bearing: 0,
      duration: 850
    });
  });

  terrainRange.addEventListener("input", (event) => {
    updateTerrain(event.target.value);
  });

  locateMe.addEventListener("click", () => {
    if (!navigator.geolocation) {
      errorBox.textContent = "Η συσκευή δεν υποστηρίζει εντοπισμό θέσης.";
      errorBox.hidden = false;
      return;
    }

    locateMe.textContent = "Εντοπισμός…";
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const center = [
          position.coords.longitude,
          position.coords.latitude
        ];

        map.flyTo({
          center,
          zoom: 13.8,
          pitch: 65,
          bearing: 0,
          duration: 1800,
          essential: true
        });

        new maplibregl.Marker()
          .setLngLat(center)
          .setPopup(
            new maplibregl.Popup({ offset: 24 }).setHTML(
              "<strong>Η θέση μου</strong><br>Εντοπίστηκε από το GPS της συσκευής."
            )
          )
          .addTo(map);

        locateMe.textContent = "📍 Θέση μου";
        panel.classList.add("closed");
      },
      () => {
        errorBox.textContent =
          "Δεν ήταν δυνατός ο εντοπισμός. Έλεγξε ότι έχεις επιτρέψει την πρόσβαση στην τοποθεσία.";
        errorBox.hidden = false;
        locateMe.textContent = "📍 Θέση μου";
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 10000
      }
    );
  });

  map.on("load", () => {
    setLoadingDone();

    const olympusMarker = document.createElement("div");
    olympusMarker.className = "marker";
    olympusMarker.innerHTML = "<span>⛰️</span>";

    new maplibregl.Marker({
      element: olympusMarker,
      anchor: "bottom"
    })
      .setLngLat([22.358, 40.085])
      .setPopup(
        new maplibregl.Popup({ offset: 28 }).setHTML(
          "<strong>Όλυμπος</strong><br>Πάτησε το αντίστοιχο κουμπί για κοντινή 3D προβολή."
        )
      )
      .addTo(map);

    map.addSource("demo-route", {
      type: "geojson",
      data: {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: [
            [23.7275, 37.9838],
            [23.15, 38.62],
            [22.61, 39.18],
            [22.358, 40.085]
          ]
        }
      }
    });

    map.addLayer({
      id: "demo-route-glow",
      type: "line",
      source: "demo-route",
      layout: {
        "line-cap": "round",
        "line-join": "round"
      },
      paint: {
        "line-color": "#061e2d",
        "line-width": 8,
        "line-opacity": 0.52
      }
    });

    map.addLayer({
      id: "demo-route-line",
      type: "line",
      source: "demo-route",
      layout: {
        "line-cap": "round",
        "line-join": "round"
      },
      paint: {
        "line-color": "#43d39e",
        "line-width": 3.5,
        "line-opacity": 0.92
      }
    });

    updateLocationInfo(map.getCenter());
  });

  map.on("idle", setLoadingDone);

  map.on("mousemove", (event) => {
    updateLocationInfo(event.lngLat);
  });

  map.on("touchend", (event) => {
    const touchPoint = event.point;
    if (!touchPoint) return;
    updateLocationInfo(map.unproject(touchPoint));
  });

  map.on("moveend", () => {
    updateLocationInfo(map.getCenter());
  });

  map.on("error", (event) => {
    console.error("Map error:", event.error || event);
    setLoadingDone();
  });

  window.setTimeout(() => {
    if (!loading.classList.contains("hidden")) {
      setLoadingDone();
      errorBox.hidden = false;
    }
  }, 15000);
})();
