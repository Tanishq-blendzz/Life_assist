/* ============================================================
   Workout Builder Module — LifeAssist AI
   Handles active workout states, Logger modal, set rows, and completions.
============================================================ */

const WorkoutBuilder = {
  activeWorkout: null,
  activeLoggerExercise: null,
  activeLoggerEditIndex: null, // null if adding new, number if editing existing card index

  init() {
    this.loadState();
    this.setupListeners();
    this.render();
  },

  loadState() {
    this.activeWorkout = Storage.getCurrentWorkout();
    if (this.activeWorkout) {
      Timer.start(this.activeWorkout.startTime);
      UI.showWorkoutWorkspace();
      this.updateContinueButton(true);
    } else {
      this.updateContinueButton(false);
    }
  },

  saveState() {
    Storage.saveCurrentWorkout(this.activeWorkout);
    this.updateContinueButton(!!this.activeWorkout);
  },

  updateContinueButton(isActive) {
    let contBtn = document.getElementById('continueWorkoutBtn');
    if (!contBtn) {
      // Create Continue Workout button on dashboard if it doesn't exist
      const heroCtaContainer = document.querySelector('.hero-quicklinks');
      if (heroCtaContainer) {
        contBtn = document.createElement('button');
        contBtn.id = 'continueWorkoutBtn';
        contBtn.className = 'hero-quick-btn active-workout-pulse';
        contBtn.style.background = 'var(--green-light)';
        contBtn.style.color = 'var(--green)';
        contBtn.style.borderColor = 'var(--green)';
        contBtn.innerHTML = '<i class="bi bi-arrow-right-circle-fill"></i> Continue Workout';
        heroCtaContainer.parentNode.insertBefore(contBtn, heroCtaContainer);
        
        contBtn.addEventListener('click', () => {
          if (this.activeWorkout) {
            UI.showWorkoutWorkspace();
            this.render();
          }
        });
      }
    }
    if (contBtn) {
      contBtn.style.display = isActive ? 'flex' : 'none';
    }
  },

  startNewSession(name = 'New Workout') {
    this.activeWorkout = {
      name: name,
      startTime: Date.now(),
      exercises: []
    };
    this.saveState();
    Timer.start(this.activeWorkout.startTime);
    UI.showWorkoutWorkspace();
    this.render();
    UI.showToast("Workout started");
  },

  resumeSession() {
    if (this.activeWorkout) {
      UI.showWorkoutWorkspace();
      this.render();
    }
  },

  cancelSession() {
    this.activeWorkout = null;
    this.saveState();
    Timer.stop();
    UI.hideWorkoutWorkspace();
    UI.showToast("Workout discarded");
  },

  setupListeners() {
    // Add Exercise triggers
    const addExBtn = document.getElementById('wwAddExerciseBtn');
    if (addExBtn) {
      addExBtn.addEventListener('click', () => {
        // Open Browse Exercises modal
        UI.openModal('exerciseBrowserModal');
        ExerciseLibrary.init();
      });
    }

    // Modal Close buttons
    const closeLoggerBtn = document.getElementById('loggerCloseBtn');
    if (closeLoggerBtn) {
      closeLoggerBtn.addEventListener('click', () => UI.closeModal('exerciseLoggerModal'));
    }
    const cancelLoggerBtn = document.getElementById('loggerCancelBtn');
    if (cancelLoggerBtn) {
      cancelLoggerBtn.addEventListener('click', () => UI.closeModal('exerciseLoggerModal'));
    }

    // Add Set to Logger
    const addSetBtn = document.getElementById('loggerAddSetBtn');
    if (addSetBtn) {
      addSetBtn.addEventListener('click', () => this.addLoggerSetRow());
    }

    // Submit Logger
    const submitBtn = document.getElementById('loggerSubmitBtn');
    if (submitBtn) {
      submitBtn.addEventListener('click', () => this.submitLoggerToWorkout());
    }

    // Finish Workout Button
    const finishBtn = document.getElementById('wwFinishBtn');
    if (finishBtn) {
      finishBtn.addEventListener('click', () => this.showFinishWorkoutScreen());
    }

    // Back Button in Workout Workspace
    const backBtn = document.getElementById('wwBackBtn');
    if (backBtn) {
      backBtn.addEventListener('click', () => {
        UI.hideWorkoutWorkspace();
      });
    }

    // Modal click overlays
    const loggerModal = document.getElementById('exerciseLoggerModal');
    if (loggerModal) {
      loggerModal.addEventListener('click', (e) => {
        if (e.target === loggerModal) UI.closeModal('exerciseLoggerModal');
      });
    }
  },

  // --- Logger Modal Operations ---
  openLogger(exercise, editIndex = null) {
    this.activeLoggerExercise = exercise;
    this.activeLoggerEditIndex = editIndex;

    const nameEl = document.getElementById('loggerExerciseName');
    if (nameEl) nameEl.textContent = exercise.name;

    const submitBtn = document.getElementById('loggerSubmitBtn');
    if (submitBtn) {
      submitBtn.textContent = editIndex !== null ? "Update Exercise" : "Add To Workout";
    }

    // Badges row
    const badgesRow = document.getElementById('loggerBadgesRow');
    if (badgesRow) {
      const diffColor = exercise.difficulty === 'Beginner' ? 'text-green bg-green-soft' :
                        exercise.difficulty === 'Intermediate' ? 'text-blue bg-blue-soft' : 'text-orange bg-orange-soft';
      badgesRow.innerHTML = `
        <span class="badge-pill bg-purple-soft text-purple" style="padding:4px 12px; border-radius:999px; font-size:12px; font-weight:600; display:inline-flex; align-items:center; gap:6px; margin-right:8px;"><i class="bi bi-person-arms-up"></i> ${exercise.primaryMuscle}</span>
        <span class="badge-pill bg-blue-soft text-blue" style="padding:4px 12px; border-radius:999px; font-size:12px; font-weight:600; display:inline-flex; align-items:center; gap:6px; margin-right:8px;"><i class="bi bi-tools"></i> ${exercise.equipment}</span>
        <span class="badge-pill ${diffColor}" style="padding:4px 12px; border-radius:999px; font-size:12px; font-weight:600; display:inline-flex; align-items:center; gap:6px;"><i class="bi bi-speedometer2"></i> ${exercise.difficulty}</span>
      `;
    }

    // Media preview switcher
    const gifPreview = document.getElementById('loggerGifPreview');
    const videoPreview = document.getElementById('loggerVideoPreview');
    if (gifPreview && videoPreview) {
      const isVideo = exercise.preview && (exercise.preview.endsWith('.mp4') || exercise.preview.endsWith('.webm'));
      if (isVideo) {
        videoPreview.src = exercise.preview;
        videoPreview.classList.remove('hidden');
        gifPreview.classList.add('hidden');
      } else {
        gifPreview.src = exercise.preview || exercise.thumbnail || 'assets/exercises/bench-press.webp';
        gifPreview.classList.remove('hidden');
        videoPreview.classList.add('hidden');
        videoPreview.src = '';
      }
    }

    // Bind fullscreen button
    const btnFullscreen = document.getElementById('btnFullscreenPreview');
    if (btnFullscreen) {
      const newBtn = btnFullscreen.cloneNode(true);
      btnFullscreen.parentNode.replaceChild(newBtn, btnFullscreen);
      newBtn.addEventListener('click', () => {
        const gif = document.getElementById('loggerGifPreview');
        const video = document.getElementById('loggerVideoPreview');
        const visibleMedia = gif.classList.contains('hidden') ? video : gif;
        if (visibleMedia) {
          if (visibleMedia.requestFullscreen) visibleMedia.requestFullscreen();
          else if (visibleMedia.webkitRequestFullscreen) visibleMedia.webkitRequestFullscreen();
          else if (visibleMedia.msRequestFullscreen) visibleMedia.msRequestFullscreen();
        }
      });
    }

    // Information panel
    const primaryMuscleEl = document.getElementById('infoPrimaryMuscle');
    if (primaryMuscleEl) primaryMuscleEl.textContent = exercise.primaryMuscle || '—';

    const secondaryMusclesEl = document.getElementById('infoSecondaryMuscles');
    if (secondaryMusclesEl) {
      secondaryMusclesEl.textContent = (exercise.secondaryMuscles && exercise.secondaryMuscles.length > 0)
        ? exercise.secondaryMuscles.join(', ')
        : 'None';
    }

    const equipmentEl = document.getElementById('infoEquipment');
    if (equipmentEl) equipmentEl.textContent = exercise.equipment || '—';

    const difficultyEl = document.getElementById('infoDifficulty');
    if (difficultyEl) difficultyEl.textContent = exercise.difficulty || '—';

    const typeEl = document.getElementById('infoType');
    if (typeEl) typeEl.textContent = exercise.category || 'Strength';

    const targetEl = document.getElementById('infoTarget');
    if (targetEl) targetEl.textContent = exercise.primaryMuscle || '—';

    const tipEl = document.getElementById('infoProTip');
    if (tipEl) tipEl.textContent = exercise.tip || '—';

    // Inject Instructions, Mistakes, and Safety/Breathing dynamically
    let extraSection = document.getElementById('loggerExtraDetails');
    if (!extraSection) {
      extraSection = document.createElement('div');
      extraSection.id = 'loggerExtraDetails';
      extraSection.className = 'logger-extra-details mt-4';
      const rightCol = document.querySelector('#exerciseLoggerModal .modal-split-right');
      if (rightCol) {
        rightCol.appendChild(extraSection);
      }
    }

    extraSection.innerHTML = `
      <div class="logger-details-section mt-3" style="border-top:1px solid rgba(255,255,255,0.08); padding-top:16px;">
        <h5 style="font-size:13px; font-weight:700; color:#ffffff; margin-bottom:10px; display:flex; align-items:center; gap:6px;"><i class="bi bi-list-ol text-purple"></i> Instructions</h5>
        <ol style="font-size:12px; color:rgba(255, 255, 255, 0.75); padding-left:16px; margin:0; line-height:1.6;">
          ${(exercise.instructions || []).map(step => `<li style="margin-bottom:6px;">${step}</li>`).join('')}
        </ol>
      </div>
      
      <div class="logger-details-section mt-3" style="border-top:1px solid rgba(255,255,255,0.08); padding-top:16px;">
        <h5 style="font-size:13px; font-weight:700; color:#ffffff; margin-bottom:10px; display:flex; align-items:center; gap:6px;"><i class="bi bi-exclamation-triangle-fill text-warning"></i> Mistakes to Avoid</h5>
        <ul style="font-size:12px; color:rgba(255, 255, 255, 0.75); padding-left:16px; margin:0; line-height:1.6;">
          ${(exercise.mistakes || []).map(m => `<li style="margin-bottom:6px;">${m}</li>`).join('')}
        </ul>
      </div>

      <div class="logger-details-section mt-3" style="border-top:1px solid rgba(255,255,255,0.08); padding-top:16px;">
        <h5 style="font-size:13px; font-weight:700; color:#ffffff; margin-bottom:10px; display:flex; align-items:center; gap:6px;"><i class="bi bi-shield-fill-check text-green"></i> Safety & Breathing</h5>
        <p style="font-size:12px; color:rgba(255, 255, 255, 0.75); margin-bottom:6px; line-height:1.6;"><strong>Breathing:</strong> ${exercise.breathing || '—'}</p>
        <ul style="font-size:12px; color:rgba(255, 255, 255, 0.75); padding-left:16px; margin:0; line-height:1.6;">
          ${(exercise.safety || []).map(s => `<li style="margin-bottom:6px;">${s}</li>`).join('')}
        </ul>
      </div>
    `;

    // Populate Sets Table
    const tbody = document.getElementById('loggerSetRows');
    if (tbody) tbody.innerHTML = '';

    if (editIndex !== null && this.activeWorkout.exercises[editIndex]) {
      const existingEx = this.activeWorkout.exercises[editIndex];
      existingEx.sets.forEach((set, idx) => {
        this.addLoggerSetRow(set.reps, set.weight, set.notes || '');
      });
    } else {
      this.addLoggerSetRow();
    }

    UI.openModal('exerciseLoggerModal');
    UI.closeModal('exerciseBrowserModal');
  },

  addLoggerSetRow(reps = '', weight = '', notes = '') {
    const tbody = document.getElementById('loggerSetRows');
    if (!tbody) return;

    const setIndex = tbody.children.length + 1;
    const row = document.createElement('tr');
    row.className = 'logger-set-row';
    row.innerHTML = `
      <td><strong>${setIndex}</strong></td>
      <td><input type="number" min="1" class="form-control text-center logger-reps" value="${reps}" placeholder="10" style="width:75px; margin:0 auto; background:rgba(255,255,255,0.05); color:#fff; border:1px solid rgba(255,255,255,0.15); border-radius:8px;"></td>
      <td><input type="number" min="0" step="0.5" class="form-control text-center logger-weight" value="${weight}" placeholder="20" style="width:85px; margin:0 auto; background:rgba(255,255,255,0.05); color:#fff; border:1px solid rgba(255,255,255,0.15); border-radius:8px;"></td>
      <td><input type="text" class="form-control logger-notes" value="${notes}" placeholder="Optional notes" style="background:rgba(255,255,255,0.05); color:#fff; border:1px solid rgba(255,255,255,0.15); border-radius:8px; font-size:12px; padding:6px 10px;"></td>
      <td><button type="button" class="btn btn-sm btn-outline-danger remove-set-btn" style="border-radius:8px; padding:4px 8px;"><i class="bi bi-trash3"></i></button></td>
    `;

    tbody.appendChild(row);

    // Bind remove button
    row.querySelector('.remove-set-btn').addEventListener('click', () => {
      row.remove();
      this.reindexLoggerRows();
    });
  },

  reindexLoggerRows() {
    const tbody = document.getElementById('loggerSetRows');
    if (!tbody) return;
    Array.from(tbody.children).forEach((row, idx) => {
      row.children[0].innerHTML = `<strong>${idx + 1}</strong>`;
    });
  },

  submitLoggerToWorkout() {
    const tbody = document.getElementById('loggerSetRows');
    if (!tbody || !this.activeLoggerExercise) return;

    const rows = tbody.querySelectorAll('.logger-set-row');
    const sets = [];

    rows.forEach(row => {
      const repsVal = row.querySelector('.logger-reps').value;
      const weightVal = row.querySelector('.logger-weight').value;
      const notesVal = row.querySelector('.logger-notes').value || '';
      sets.push({
        reps: repsVal !== '' ? parseInt(repsVal, 10) : 0,
        weight: weightVal !== '' ? parseFloat(weightVal) : 0,
        notes: notesVal
      });
    });

    if (sets.length === 0) {
      UI.showToast("Add at least one set");
      return;
    }

    if (!this.activeWorkout) {
      this.startNewSession("Quick Workout");
    }

    const exData = {
      exerciseId: this.activeLoggerExercise.id,
      name: this.activeLoggerExercise.name,
      category: this.activeLoggerExercise.category,
      primaryMuscle: this.activeLoggerExercise.primaryMuscle,
      equipment: this.activeLoggerExercise.equipment,
      icon: this.activeLoggerExercise.icon,
      thumbnail: this.activeLoggerExercise.thumbnail,
      preview: this.activeLoggerExercise.preview,
      tip: this.activeLoggerExercise.tip,
      collapsed: false,
      sets: sets
    };

    if (this.activeLoggerEditIndex !== null) {
      this.activeWorkout.exercises[this.activeLoggerEditIndex] = exData;
      UI.showToast(`Updated ${exData.name}`);
    } else {
      this.activeWorkout.exercises.push(exData);
      UI.showToast(`${exData.name} added`);
    }

    this.saveState();
    UI.closeModal('exerciseLoggerModal');
    this.render();
  },

  // --- Rendering Active Workout Workspace ---
  render() {
    const container = document.getElementById('wwExerciseList');
    const empty = document.getElementById('wwEmptyState');
    if (!container || !this.activeWorkout) return;

    container.innerHTML = '';
    const hasExercises = this.activeWorkout.exercises.length > 0;
    if (empty) empty.style.display = hasExercises ? 'none' : 'flex';

    this.activeWorkout.exercises.forEach((ex, idx) => {
      const card = this.buildExerciseCard(ex, idx);
      container.appendChild(card);
    });

    this.updateStats();
  },

  getPreviousPerformances(exerciseId) {
    const history = Storage.getWorkoutHistory();
    for (let i = history.length - 1; i >= 0; i--) {
      const workout = history[i];
      const match = workout.exercises.find(e => e.exerciseId === exerciseId);
      if (match && match.sets && match.sets.length) {
        return match.sets.map(s => `${s.weight} kg × ${s.reps}`);
      }
    }
    return [];
  },

  getPRWeight(exerciseId) {
    const prs = Storage.getPersonalRecords();
    return prs[exerciseId] ? `${prs[exerciseId].weight} kg` : '—';
  },

  buildExerciseCard(ex, idx) {
    const card = document.createElement('div');
    card.className = 'card ww-exercise-card' + (ex.collapsed ? ' collapsed' : '');
    card.style.marginBottom = '16px';
    card.style.background = 'rgba(255, 255, 255, 0.03)';
    card.style.backdropFilter = 'blur(10px)';
    card.style.border = '1px solid rgba(255, 255, 255, 0.08)';
    card.style.borderRadius = '16px';

    const previousSets = this.getPreviousPerformances(ex.exerciseId);
    const prWeight = this.getPRWeight(ex.exerciseId);
    const lastPerformance = previousSets[0] || '—';

    // Build sets display table/rows
    let setsContentHTML = '';
    if (ex.collapsed) {
      // Summary display when collapsed
      setsContentHTML = `
        <div class="collapsed-sets-summary" style="padding: 12px 16px; font-size:13px; color:var(--muted);">
          ${ex.sets.map((s, sIdx) => `<div>Set ${sIdx + 1}: <strong>${s.weight} kg × ${s.reps} reps</strong> ${s.notes ? `<span class="ms-2" style="font-size:11px; font-style:italic; color:var(--text-secondary);">(${s.notes})</span>` : ''}</div>`).join('')}
        </div>
      `;
    } else {
      // Interactive editable grid/table when expanded
      const baseEx = window.EXERCISES.find(e => e.id === ex.exerciseId) || ex;
      const previewUrl = baseEx.preview || baseEx.thumbnail || 'assets/exercises/bench-press.webp';
      const isBench = baseEx.name && baseEx.name.toLowerCase().includes("bench press");
      
      const gifHTML = isBench ? `
        <div class="card-gif-demo" style="text-align:center; margin-bottom:14px; border-radius:12px; overflow:hidden; background:#000; aspect-ratio:1.6; max-height:160px; display:flex; align-items:center; justify-content:center;">
          <img src="${previewUrl}" style="width:100%; height:100%; object-fit:cover; border-radius:12px;">
        </div>
      ` : '';

      setsContentHTML = `
        <div style="padding:0 16px 16px;">
          ${gifHTML}
          <table class="table table-borderless text-white mb-2" style="font-size:13px; vertical-align:middle;">
            <thead>
              <tr style="border-bottom:1px solid rgba(255,255,255,0.06); color:var(--muted);">
                <th>SET</th>
                <th>PREVIOUS</th>
                <th>REPS</th>
                <th>WEIGHT</th>
                <th>NOTES</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${ex.sets.map((s, sIdx) => {
                const prev = previousSets[sIdx] || '—';
                return `
                  <tr class="workout-set-row" data-set-idx="${sIdx}">
                    <td><strong>${sIdx + 1}</strong></td>
                    <td style="color:var(--muted);">${prev}</td>
                    <td><input type="number" min="0" class="form-control text-center input-reps text-white" value="${s.reps}" style="max-width:70px; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); padding:4px;"></td>
                    <td><input type="number" min="0" step="0.5" class="form-control text-center input-weight text-white" value="${s.weight}" style="max-width:80px; background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); padding:4px;"></td>
                    <td><input type="text" class="form-control input-notes text-white" value="${s.notes || ''}" placeholder="Warmup, dropset..." style="background:rgba(255,255,255,0.04); border:1px solid rgba(255,255,255,0.08); padding:4px; font-size:12px;"></td>
                    <td><button type="button" class="btn btn-link text-danger btn-delete-set p-0" style="border:none;"><i class="bi bi-trash3"></i></button></td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
          <div class="d-flex gap-2">
            <button type="button" class="btn btn-sm btn-outline-light btn-add-card-set"><i class="bi bi-plus-lg"></i> Add Set</button>
            <button type="button" class="btn btn-sm btn-outline-light btn-duplicate-card-set"><i class="bi bi-copy"></i> Duplicate Set</button>
          </div>
        </div>
      `;
    }

    const baseEx = window.EXERCISES.find(e => e.id === ex.exerciseId) || ex;
    const thumbUrl = baseEx.thumbnail || 'assets/exercises/bench-press.webp';

    card.innerHTML = `
      <div class="card-body p-3 d-flex flex-column gap-2">
        <div class="d-flex justify-content-between align-items-start">
          <div class="d-flex gap-3 align-items-center">
            <div class="ww-card-thumb-container" style="width:40px; height:40px; border-radius:8px; overflow:hidden; flex-shrink:0; background:#000; display:flex; align-items:center; justify-content:center;">
              <img src="${thumbUrl}" alt="" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" style="width:100%; height:100%; object-fit:cover;">
              <div style="display:none; width:100%; height:100%; align-items:center; justify-content:center; background:rgba(108,92,231,0.15); color:var(--purple); font-size:18px;"><i class="bi ${ex.icon || 'bi-lightning-charge-fill'}"></i></div>
            </div>
            <div>
              <h4 style="margin:0; font-size:16px; font-weight:700;">${ex.name}</h4>
              <div style="display:flex; gap:6px; margin-top:4px;">
                <span style="font-size:9.5px; padding:2px 6px; border-radius:4px; font-weight:600; background:var(--purple-soft); color:var(--purple);"><i class="bi bi-person-arms-up"></i> ${ex.primaryMuscle || ex.category}</span>
                <span style="font-size:9.5px; padding:2px 6px; border-radius:4px; font-weight:600; background:var(--blue-soft); color:var(--blue);"><i class="bi bi-tools"></i> ${ex.equipment || 'Bodyweight'}</span>
              </div>
            </div>
          </div>
          <div class="d-flex gap-2 align-items-center">
            <button class="btn btn-link text-white p-0 btn-toggle-collapse" style="font-size:18px; border:none; outline:none;"><i class="bi ${ex.collapsed ? 'bi-chevron-down' : 'bi-chevron-up'}"></i></button>
          </div>
        </div>
        
        <div class="d-flex justify-content-between" style="font-size:12px; border-top:1px solid rgba(255,255,255,0.04); padding-top:8px; margin:4px 0;">
          <div><span style="color:var(--muted);">Last Workout:</span> <strong>${lastPerformance}</strong></div>
          <div><span style="color:var(--muted);">PR Weight:</span> <strong>${prWeight}</strong></div>
        </div>

        ${setsContentHTML}

        <div class="d-flex gap-3 justify-content-end" style="border-top: 1px solid rgba(255,255,255,0.04); padding-top:8px; font-size:13px; font-weight:500;">
          <button type="button" class="btn btn-link text-white p-0 btn-edit-card" style="text-decoration:none;"><i class="bi bi-pencil-square"></i> Edit</button>
          <button type="button" class="btn btn-link text-white p-0 btn-duplicate-card" style="text-decoration:none;"><i class="bi bi-copy"></i> Duplicate</button>
          <button type="button" class="btn btn-link text-danger p-0 btn-delete-card" style="text-decoration:none;"><i class="bi bi-trash3"></i> Delete</button>
        </div>
      </div>
    `;

    // Caret collapse trigger
    card.querySelector('.btn-toggle-collapse').addEventListener('click', () => {
      ex.collapsed = !ex.collapsed;
      this.saveState();
      this.render();
    });

    // Sub-tables listeners if not collapsed
    if (!ex.collapsed) {
      // In-line inputs changes
      card.querySelectorAll('.workout-set-row').forEach(row => {
        const sIdx = parseInt(row.dataset.setIdx, 10);
        const repsInput = row.querySelector('.input-reps');
        const weightInput = row.querySelector('.input-weight');
        const notesInput = row.querySelector('.input-notes');

        repsInput.addEventListener('input', () => {
          ex.sets[sIdx].reps = parseInt(repsInput.value, 10) || 0;
          this.saveState();
          this.updateStats();
        });

        weightInput.addEventListener('input', () => {
          ex.sets[sIdx].weight = parseFloat(weightInput.value) || 0;
          this.saveState();
          this.updateStats();
        });

        notesInput.addEventListener('input', () => {
          ex.sets[sIdx].notes = notesInput.value;
          this.saveState();
        });

        row.querySelector('.btn-delete-set').addEventListener('click', () => {
          ex.sets.splice(sIdx, 1);
          if (ex.sets.length === 0) ex.sets.push({ reps: 0, weight: 0, notes: '' });
          this.saveState();
          this.render();
        });
      });

      // Add set row
      card.querySelector('.btn-add-card-set').addEventListener('click', () => {
        ex.sets.push({ reps: 0, weight: 0, notes: '' });
        this.saveState();
        this.render();
      });

      // Duplicate set row
      card.querySelector('.btn-duplicate-card-set').addEventListener('click', () => {
        const lastSet = ex.sets[ex.sets.length - 1];
        ex.sets.push(lastSet ? { ...lastSet } : { reps: 0, weight: 0, notes: '' });
        this.saveState();
        this.render();
      });
    }

    // Card edit button (opens logger modal pre-filled)
    card.querySelector('.btn-edit-card').addEventListener('click', () => {
      const baseEx = window.EXERCISES.find(e => e.id === ex.exerciseId);
      this.openLogger(baseEx || ex, idx);
    });

    // Card duplicate button (duplicates full card)
    card.querySelector('.btn-duplicate-card').addEventListener('click', () => {
      const clone = JSON.parse(JSON.stringify(ex));
      this.activeWorkout.exercises.splice(idx + 1, 0, clone);
      this.saveState();
      this.render();
      UI.showToast(`Duplicated ${ex.name}`);
    });

    // Card delete button
    card.querySelector('.btn-delete-card').addEventListener('click', () => {
      this.activeWorkout.exercises.splice(idx, 1);
      this.saveState();
      this.render();
      UI.showToast(`Deleted ${ex.name}`);
    });

    return card;
  },

  updateStats() {
    if (!this.activeWorkout) return;
    const exercises = this.activeWorkout.exercises;
    const totalSets = exercises.reduce((s, ex) => s + ex.sets.length, 0);
    const totalReps = exercises.reduce((s, ex) => s + ex.sets.reduce((ss, st) => ss + (st.reps || 0), 0), 0);
    const totalVolume = exercises.reduce((s, ex) => s + ex.sets.reduce((ss, st) => ss + ((st.weight || 0) * (st.reps || 0)), 0), 0);
    const durationMin = Timer.getDurationMin();
    const estCalories = Math.round(durationMin * 6.5 + totalVolume * 0.015);

    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('wwExerciseCount', exercises.length);
    set('wwTotalSets', totalSets);
    set('wwTotalReps', totalReps);
    set('wwSumExercises', exercises.length);
    set('wwSumSets', totalSets);
    set('wwSumReps', totalReps);
    set('wwSumCalories', `${estCalories} kcal`);
  },

  // --- Finish Workout flow ---
  showFinishWorkoutScreen() {
    if (!this.activeWorkout) return;
    if (this.activeWorkout.exercises.length === 0) {
      UI.showToast("Add at least one exercise before finishing");
      return;
    }

    const durationMin = Timer.getDurationMin();
    const exercisesCount = this.activeWorkout.exercises.length;
    const totalSets = this.activeWorkout.exercises.reduce((s, ex) => s + ex.sets.length, 0);
    const totalReps = this.activeWorkout.exercises.reduce((s, ex) => s + ex.sets.reduce((ss, st) => ss + (st.reps || 0), 0), 0);
    const totalVolume = this.activeWorkout.exercises.reduce((s, ex) => s + ex.sets.reduce((ss, st) => ss + ((st.weight || 0) * (st.reps || 0)), 0), 0);
    const estCalories = Math.round(durationMin * 6.5 + totalVolume * 0.015);

    // Create the Finish Workout modal structure if not already present in DOM
    let finishModal = document.getElementById('finishWorkoutModal');
    if (!finishModal) {
      finishModal = document.createElement('div');
      finishModal.id = 'finishWorkoutModal';
      finishModal.className = 'modal-overlay hidden';
      finishModal.innerHTML = `
        <div class="modal">
          <div class="modal-head">
            <h3>🎉 Workout Complete!</h3>
            <button class="modal-close" id="finishCloseBtn">✕</button>
          </div>
          <div class="modal-body text-center text-white" style="padding:20px 0;">
            <p>Outstanding effort, Tanishq! Here is your training summary:</p>
            <div class="d-grid" style="grid-template-columns: repeat(2,1fr); gap:12px; margin:20px 0;">
              <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); border-radius:12px; padding:12px;">
                <span style="color:var(--muted); font-size:12px; display:block;">DURATION</span>
                <strong id="finishDuration" style="font-size:18px; color:var(--purple);">0 min</strong>
              </div>
              <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); border-radius:12px; padding:12px;">
                <span style="color:var(--muted); font-size:12px; display:block;">EXERCISES</span>
                <strong id="finishExercises" style="font-size:18px; color:var(--purple);">0</strong>
              </div>
              <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); border-radius:12px; padding:12px;">
                <span style="color:var(--muted); font-size:12px; display:block;">TOTAL SETS</span>
                <strong id="finishSets" style="font-size:18px; color:var(--purple);">0</strong>
              </div>
              <div style="background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); border-radius:12px; padding:12px;">
                <span style="color:var(--muted); font-size:12px; display:block;">CALORIES</span>
                <strong id="finishCalories" style="font-size:18px; color:var(--purple);">0 kcal</strong>
              </div>
            </div>
            <div class="d-flex flex-column gap-2" style="margin-top:20px;">
              <button class="primary-btn w-100" id="btnSaveWorkoutSession">Save Workout</button>
              <button class="secondary-btn w-100" id="btnSaveAsPlan">Save As Workout Plan</button>
              <button class="btn btn-link text-danger w-100 mt-2" id="btnFinishDiscard" style="text-decoration:none;">Discard Session</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(finishModal);

      // Listeners
      document.getElementById('finishCloseBtn').addEventListener('click', () => UI.closeModal('finishWorkoutModal'));
      document.getElementById('btnSaveWorkoutSession').addEventListener('click', () => this.saveWorkoutSessionToHistory());
      document.getElementById('btnSaveAsPlan').addEventListener('click', () => this.openSaveAsPlanModal());
      document.getElementById('btnFinishDiscard').addEventListener('click', () => {
        UI.closeModal('finishWorkoutModal');
        this.cancelSession();
      });
    }

    // Populate data
    document.getElementById('finishDuration').textContent = `${durationMin} min`;
    document.getElementById('finishExercises').textContent = exercisesCount;
    document.getElementById('finishSets').textContent = totalSets;
    document.getElementById('finishCalories').textContent = `${estCalories} kcal`;

    UI.openModal('finishWorkoutModal');
  },

  saveWorkoutSessionToHistory() {
    const durationMin = Timer.getDurationMin();
    const totalVolume = this.activeWorkout.exercises.reduce((s, ex) => s + ex.sets.reduce((ss, st) => ss + ((st.weight || 0) * (st.reps || 0)), 0), 0);
    const estCalories = Math.round(durationMin * 6.5 + totalVolume * 0.015);
    const totalSets = this.activeWorkout.exercises.reduce((s, ex) => s + ex.sets.length, 0);
    const totalReps = this.activeWorkout.exercises.reduce((s, ex) => s + ex.sets.reduce((ss, st) => ss + (st.reps || 0), 0), 0);

    // Save Personal Records
    const prs = Storage.getPersonalRecords();
    this.activeWorkout.exercises.forEach(ex => {
      const maxSet = ex.sets.reduce((max, s) => s.weight > max.weight ? s : max, { weight: 0, reps: 0 });
      if (maxSet.weight > 0) {
        const existing = prs[ex.exerciseId];
        if (!existing || maxSet.weight > existing.weight) {
          prs[ex.exerciseId] = {
            weight: maxSet.weight,
            reps: maxSet.reps,
            date: new Date().toISOString().slice(0,10)
          };
        }
      }
    });
    Storage.savePersonalRecords(prs);

    // Add to history
    const history = Storage.getWorkoutHistory();
    const entry = {
      id: 'h' + Math.random().toString(36).slice(2, 9),
      name: this.activeWorkout.name || 'Workout',
      date: new Date().toISOString().slice(0, 10),
      durationMin,
      exercises: this.activeWorkout.exercises,
      totalSets,
      totalReps,
      estCalories
    };
    history.push(entry);
    Storage.saveWorkoutHistory(history);

    // Legacy support trigger (to keep the statistics dashboard up-to-date)
    if (window.log && typeof window.saveLog === 'function') {
      const primaryCategory = this.activeWorkout.exercises[0]?.category || 'Legs';
      window.log.push({
        id: 'legacy-' + entry.id,
        date: entry.date,
        name: entry.name,
        muscle: primaryCategory,
        duration: durationMin,
        calories: estCalories,
        exercises: this.activeWorkout.exercises.length,
        sets: totalSets,
        workouts: 1
      });
      window.saveLog();
    }

    // Sync exact sets/exercises counts directly to the central state store
    if (typeof window.StateManager !== 'undefined') {
      try {
        window.StateManager.updateToday('fitness', {
          totalSets: totalSets,
          exercisesCount: this.activeWorkout.exercises.length,
          durationMinutes: durationMin,
          workoutName: entry.name,
          status: 'completed'
        });
      } catch(e) {}
    }

    // Clean up
    this.activeWorkout = null;
    this.saveState();
    Timer.stop();
    UI.closeModal('finishWorkoutModal');
    UI.hideWorkoutWorkspace();

    // Trigger dashboard updates
    if (typeof window.renderAll === 'function') {
      window.renderAll();
    }

    UI.showToast("Workout Saved");
  },

  openSaveAsPlanModal() {
    UI.closeModal('finishWorkoutModal');
    
    // We can use the existing savePlanModal in the HTML
    const spNameInput = document.getElementById('spName');
    if (spNameInput) {
      spNameInput.value = this.activeWorkout.name || '';
    }
    
    UI.openModal('savePlanModal');
    
    // Unbind and bind new submit listener for Save Plan Form
    const savePlanForm = document.getElementById('savePlanForm');
    if (savePlanForm) {
      const newForm = savePlanForm.cloneNode(true);
      savePlanForm.parentNode.replaceChild(newForm, savePlanForm);
      
      newForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const planName = document.getElementById('spName').value.trim();
        const description = document.getElementById('spDescription').value.trim();
        
        if (!planName) return;

        const plans = Storage.getWorkoutPlans();
        const newPlan = {
          id: 'p' + Math.random().toString(36).slice(2, 9),
          name: planName,
          description: description || 'Workout plan template',
          icon: 'bi-lightning-charge-fill',
          exercises: this.activeWorkout.exercises.length,
          exerciseList: this.activeWorkout.exercises.map(ex => ({
            exerciseId: ex.exerciseId,
            name: ex.name,
            category: ex.category,
            equipment: ex.equipment,
            icon: ex.icon,
            sets: ex.sets.map(s => ({ reps: s.reps, weight: s.weight }))
          })),
          duration: Timer.getDurationMin(),
          difficulty: 'Custom',
          muscle: this.activeWorkout.exercises[0]?.category || 'Chest',
          custom: true,
          createdAt: Date.now()
        };

        plans.push(newPlan);
        Storage.saveWorkoutPlans(plans);

        // Clean active session
        this.activeWorkout = null;
        this.saveState();
        Timer.stop();
        
        UI.closeModal('savePlanModal');
        UI.hideWorkoutWorkspace();

        if (typeof window.renderAll === 'function') {
          // Re-render legacy plans integration if exists
          if (window.workoutPlansLibrary) {
            window.workoutPlansLibrary.push(newPlan);
          }
          window.renderAll();
        }

        UI.showToast("Workout Plan Created");
      });
    }
  },

  loadWorkoutFromPlan(planId) {
    const plans = Storage.getWorkoutPlans();
    // Also check built-in templates if exist in workspace
    let selectedPlan = plans.find(p => p.id === planId);
    
    if (!selectedPlan && window.workoutPlansLibrary) {
      selectedPlan = window.workoutPlansLibrary.find(p => p.id === planId);
    }

    if (!selectedPlan) return;

    this.activeWorkout = {
      name: selectedPlan.name,
      startTime: Date.now(),
      exercises: selectedPlan.exerciseList.map(ex => ({
        exerciseId: ex.exerciseId,
        name: ex.name,
        category: ex.category,
        equipment: ex.equipment,
        icon: ex.icon,
        collapsed: false,
        sets: ex.sets && ex.sets.length ? ex.sets.map(s => ({ reps: s.reps, weight: s.weight })) : [{ reps: 10, weight: 20 }]
      }))
    };

    this.saveState();
    Timer.start(this.activeWorkout.startTime);
    UI.showWorkoutWorkspace();
    this.render();
    UI.showToast(`Loaded "${selectedPlan.name}"`);
  }
};

window.WorkoutBuilder = WorkoutBuilder;
