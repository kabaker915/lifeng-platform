const nowISO = () => new Date().toISOString();

export function createStore({ db, BackendError }) {
  const databaseUnavailable = () => {
    throw new BackendError('service_unavailable', 503);
  };
  const ok = (result) => {
    if (!result || result.error) databaseUnavailable();
    return result.data;
  };
  const first = (result) => {
    const rows = ok(result);
    return Array.isArray(rows) && rows.length ? rows[0] : null;
  };

  return {
    async getProfile(uid) {
      return first(
        await db.from('profiles')
          .select('user_id,display_name,created_at')
          .eq('user_id', uid)
          .limit(1)
      );
    },

    async upsertProfile(uid, displayName) {
      const existing = first(
        await db.from('profiles')
          .select('user_id,display_name,created_at')
          .eq('user_id', uid)
          .limit(1)
      );
      if (existing) {
        ok(await db.from('profiles')
          .update({ display_name: displayName })
          .eq('user_id', uid));
        return { display_name: displayName, created_at: existing.created_at };
      }
      const createdAt = nowISO();
      ok(await db.from('profiles').insert({
        user_id: uid,
        display_name: displayName,
        created_at: createdAt,
      }));
      return { display_name: displayName, created_at: createdAt };
    },

    async getEvents(uid) {
      return ok(await db.from('events')
        .select('id,kind,ref,xp,meta,created_at')
        .eq('owner_id', uid)
        .order('created_at', { ascending: true })
        .limit(1000)) ?? [];
    },

    async findEvent(uid, kind, ref) {
      return first(await db.from('events')
        .select('id')
        .eq('owner_id', uid)
        .eq('kind', kind)
        .eq('ref', ref)
        .limit(1));
    },

    async insertEvent(row) {
      ok(await db.from('events').insert(row));
    },

    async getProgress(uid) {
      return ok(await db.from('progress')
        .select('id,item_type,item_id,score,data,updated_at')
        .eq('owner_id', uid)
        .limit(500)) ?? [];
    },

    async insertProgress(row) {
      ok(await db.from('progress').insert(row));
    },

    async updateProgress(uid, id, patch) {
      ok(await db.from('progress')
        .update(patch)
        .eq('owner_id', uid)
        .eq('id', id));
    },

    async getAttempts(uid) {
      return ok(await db.from('attempts')
        .select('question_id,choice,correct,created_at')
        .eq('owner_id', uid)
        .order('created_at', { ascending: true })
        .limit(1000)) ?? [];
    },

    async insertAttempt(row) {
      ok(await db.from('attempts').insert(row));
    },

    async getExams(uid) {
      return ok(await db.from('exams')
        .select('id,question_ids,answers,started_at,submitted_at,score,total')
        .eq('owner_id', uid)
        .order('started_at', { ascending: false })
        .limit(100)) ?? [];
    },

    async getExam(uid, id) {
      return first(await db.from('exams')
        .select('id,question_ids,answers,started_at,submitted_at,score,total')
        .eq('owner_id', uid)
        .eq('id', id)
        .limit(1));
    },

    async insertExam(row) {
      ok(await db.from('exams').insert(row));
    },

    async updateExam(uid, id, patch) {
      ok(await db.from('exams')
        .update(patch)
        .eq('owner_id', uid)
        .eq('id', id));
    },

    async getMission(uid) {
      const row = first(await db.from('mission_state')
        .select('data,updated_at')
        .eq('owner_id', uid)
        .limit(1));
      return row?.data ?? null;
    },

    async saveMission(uid, data) {
      const existing = first(await db.from('mission_state')
        .select('owner_id')
        .eq('owner_id', uid)
        .limit(1));
      if (existing) {
        ok(await db.from('mission_state')
          .update({ data, updated_at: nowISO() })
          .eq('owner_id', uid));
      } else {
        ok(await db.from('mission_state').insert({
          owner_id: uid,
          data,
          updated_at: nowISO(),
        }));
      }
    },

    async getReport(uid) {
      return first(await db.from('reports')
        .select('draft,score,feedback,updated_at')
        .eq('owner_id', uid)
        .limit(1));
    },

    async saveReport(uid, { draft, score = null, feedback = null, keepScore = true }) {
      const existing = first(await db.from('reports')
        .select('draft,score,feedback,updated_at')
        .eq('owner_id', uid)
        .limit(1));
      if (existing) {
        const patch = { draft, updated_at: nowISO() };
        if (!keepScore) {
          patch.score = score;
          patch.feedback = feedback;
        }
        ok(await db.from('reports')
          .update(patch)
          .eq('owner_id', uid));
      } else {
        ok(await db.from('reports').insert({
          owner_id: uid,
          draft,
          score,
          feedback,
          updated_at: nowISO(),
        }));
      }
    },

    async getCareerRole(uid) {
      const row = first(await db.from('career_profiles')
        .select('role')
        .eq('owner_id', uid)
        .limit(1));
      return row?.role || null;
    },

    async saveCareerRole(uid, role) {
      const existing = first(await db.from('career_profiles')
        .select('owner_id')
        .eq('owner_id', uid)
        .limit(1));
      if (existing) {
        ok(await db.from('career_profiles')
          .update({ role, updated_at: nowISO() })
          .eq('owner_id', uid));
      } else {
        ok(await db.from('career_profiles').insert({
          owner_id: uid,
          role,
          updated_at: nowISO(),
        }));
      }
    },

    async getCaseProgress(uid) {
      return ok(await db.from('case_progress')
        .select('case_id,score,delivered,data,updated_at')
        .eq('owner_id', uid)
        .limit(1000)) ?? [];
    },

    async saveCaseProgress(uid, caseId, score, delivered, data) {
      const existing = first(await db.from('case_progress')
        .select('case_id,score,delivered')
        .eq('owner_id', uid)
        .eq('case_id', caseId)
        .limit(1));
      if (!existing) {
        ok(await db.from('case_progress').insert({
          id: crypto.randomUUID(),
          owner_id: uid,
          case_id: caseId,
          score,
          delivered,
          data,
          updated_at: nowISO(),
        }));
      } else if (score > existing.score) {
        ok(await db.from('case_progress')
          .update({ score, delivered, data, updated_at: nowISO() })
          .eq('owner_id', uid)
          .eq('case_id', caseId));
      }
      const best = first(await db.from('case_progress')
        .select('score,delivered')
        .eq('owner_id', uid)
        .eq('case_id', caseId)
        .limit(1));
      return { bestScore: best?.score ?? score, delivered: !!best?.delivered };
    },

    async mergeGuest(guestOwner, userId) {
      const json = (value) => {
        if (!value) return {};
        if (typeof value === 'string') {
          try { return JSON.parse(value); } catch { return {}; }
        }
        return value;
      };
      let touched = false;

      const guestEvents = ok(await db.from('events')
        .select('id,kind,ref')
        .eq('owner_id', guestOwner)
        .limit(1000)) ?? [];
      const userEvents = ok(await db.from('events')
        .select('kind,ref')
        .eq('owner_id', userId)
        .limit(1000)) ?? [];
      const userEventKeys = new Set(userEvents.map((row) => `${row.kind}\u0000${row.ref}`));
      for (const row of guestEvents) {
        touched = true;
        if (userEventKeys.has(`${row.kind}\u0000${row.ref}`)) {
          ok(await db.from('events').delete().eq('owner_id', guestOwner).eq('id', row.id));
        } else {
          ok(await db.from('events').update({ owner_id: userId }).eq('owner_id', guestOwner).eq('id', row.id));
        }
      }

      const guestProgress = ok(await db.from('progress')
        .select('id,item_type,item_id,score,data,updated_at')
        .eq('owner_id', guestOwner)
        .limit(1000)) ?? [];
      const userProgress = ok(await db.from('progress')
        .select('id,item_type,item_id,score,data,updated_at')
        .eq('owner_id', userId)
        .limit(1000)) ?? [];
      const userProgressMap = new Map(userProgress.map((row) => [`${row.item_type}\u0000${row.item_id}`, row]));
      for (const row of guestProgress) {
        touched = true;
        const key = `${row.item_type}\u0000${row.item_id}`;
        const existing = userProgressMap.get(key);
        if (!existing) {
          ok(await db.from('progress').update({ owner_id: userId }).eq('owner_id', guestOwner).eq('id', row.id));
        } else {
          if ((row.score ?? -1) > (existing.score ?? -1)) {
            ok(await db.from('progress').update({
              score: row.score,
              data: row.data,
              updated_at: row.updated_at,
            }).eq('owner_id', userId).eq('id', existing.id));
          }
          ok(await db.from('progress').delete().eq('owner_id', guestOwner).eq('id', row.id));
        }
      }

      touched = touched || (ok(await db.from('attempts').select('id').eq('owner_id', guestOwner).limit(1)) ?? []).length > 0;
      ok(await db.from('attempts').update({ owner_id: userId }).eq('owner_id', guestOwner));
      touched = touched || (ok(await db.from('exams').select('id').eq('owner_id', guestOwner).limit(1)) ?? []).length > 0;
      ok(await db.from('exams').update({ owner_id: userId }).eq('owner_id', guestOwner));

      const guestMission = first(await db.from('mission_state')
        .select('owner_id,data')
        .eq('owner_id', guestOwner)
        .limit(1));
      if (guestMission) {
        touched = true;
        const userMission = first(await db.from('mission_state')
          .select('owner_id,data')
          .eq('owner_id', userId)
          .limit(1));
        if (!userMission) {
          ok(await db.from('mission_state').update({ owner_id: userId }).eq('owner_id', guestOwner));
        } else {
          const g = json(guestMission.data);
          const u = json(userMission.data);
          const phases = { ...(g.phases || {}), ...(u.phases || {}) };
          for (const [key, value] of Object.entries(g.phases || {})) if (value) phases[key] = true;
          const evidenceIds = [...new Set([...(g.evidenceIds || []), ...(u.evidenceIds || [])])];
          const tasks = { ...(g.tasks || {}), ...(u.tasks || {}) };
          const hasDraft = (d) => !!d && Object.values(d).some((v) => String(v || '').trim() !== '');
          const reportDraft = hasDraft(u.reportDraft) ? u.reportDraft : (g.reportDraft || u.reportDraft || {});
          const merged = { ...u, ...g, phases, evidenceIds, tasks, reportDraft };
          ok(await db.from('mission_state').update({
            data: merged,
            updated_at: new Date().toISOString(),
          }).eq('owner_id', userId));
          ok(await db.from('mission_state').delete().eq('owner_id', guestOwner));
        }
      }

      const guestReport = first(await db.from('reports')
        .select('owner_id,draft,score,feedback')
        .eq('owner_id', guestOwner)
        .limit(1));
      if (guestReport) {
        touched = true;
        const userReport = first(await db.from('reports')
          .select('owner_id,draft,score,feedback')
          .eq('owner_id', userId)
          .limit(1));
        if (!userReport) {
          ok(await db.from('reports').update({ owner_id: userId }).eq('owner_id', guestOwner));
        } else {
          if ((guestReport.score ?? -1) > (userReport.score ?? -1)) {
            ok(await db.from('reports').update({
              draft: guestReport.draft,
              score: guestReport.score,
              feedback: guestReport.feedback,
              updated_at: new Date().toISOString(),
            }).eq('owner_id', userId));
          }
          ok(await db.from('reports').delete().eq('owner_id', guestOwner));
        }
      }

      const guestProfile = first(await db.from('profiles')
        .select('user_id,display_name,created_at')
        .eq('user_id', guestOwner)
        .limit(1));
      if (guestProfile) {
        touched = true;
        const userProfile = first(await db.from('profiles')
          .select('user_id')
          .eq('user_id', userId)
          .limit(1));
        if (!userProfile) {
          ok(await db.from('profiles').update({ user_id: userId }).eq('user_id', guestOwner));
        } else {
          ok(await db.from('profiles').delete().eq('user_id', guestOwner));
        }
      }

      const guestCareer = first(await db.from('career_profiles')
        .select('role')
        .eq('owner_id', guestOwner)
        .limit(1));
      if (guestCareer) {
        touched = true;
        const userCareer = first(await db.from('career_profiles')
          .select('role')
          .eq('owner_id', userId)
          .limit(1));
        if (!userCareer) {
          ok(await db.from('career_profiles')
            .update({ owner_id: userId })
            .eq('owner_id', guestOwner));
        } else {
          ok(await db.from('career_profiles').delete().eq('owner_id', guestOwner));
        }
      }

      const guestCases = ok(await db.from('case_progress')
        .select('owner_id,case_id,score,delivered,data,updated_at')
        .eq('owner_id', guestOwner)
        .limit(1000)) ?? [];
      const userCases = ok(await db.from('case_progress')
        .select('owner_id,case_id,score,delivered')
        .eq('owner_id', userId)
        .limit(1000)) ?? [];
      const userCaseMap = new Map(userCases.map((row) => [row.case_id, row]));
      for (const row of guestCases) {
        touched = true;
        const existing = userCaseMap.get(row.case_id);
        if (!existing) {
          ok(await db.from('case_progress')
            .update({ owner_id: userId })
            .eq('owner_id', guestOwner)
            .eq('case_id', row.case_id));
        } else {
          if ((row.score ?? -1) > (existing.score ?? -1)) {
            ok(await db.from('case_progress')
              .update({
                score: row.score,
                delivered: row.delivered,
                data: row.data,
                updated_at: row.updated_at,
              })
              .eq('owner_id', userId)
              .eq('case_id', row.case_id));
          }
          ok(await db.from('case_progress')
            .delete()
            .eq('owner_id', guestOwner)
            .eq('case_id', row.case_id));
        }
      }

      for (const table of ['events', 'progress', 'attempts', 'exams', 'mission_state', 'reports', 'career_profiles', 'case_progress']) {
        ok(await db.from(table).delete().eq('owner_id', guestOwner));
      }
      ok(await db.from('profiles').delete().eq('user_id', guestOwner));
      return touched;
    },

    async deleteAllForUser(uid) {
      for (const table of ['events', 'progress', 'attempts', 'exams', 'mission_state', 'reports', 'career_profiles', 'case_progress']) {
        ok(await db.from(table).delete().eq('owner_id', uid));
      }
    },
  };
}
