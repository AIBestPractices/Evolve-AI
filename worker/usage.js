// Daily usage counter: one Durable Object per UTC day (named by the date), SQLite-backed.
// It stores only a total and a count per hashed IP (see hashIp in chat.js), never messages or raw IPs.
// Two days after it is first used, an alarm deletes everything it stored.
import { DurableObject } from 'cloudflare:workers';
import { recordUsage } from './chat.js';

const KEEP_MS = 2 * 24 * 60 * 60 * 1000;

export class UsageCounter extends DurableObject {
  /** Counts one request. Returns { allowed, reason?, used, total }. Called over RPC from the Worker. */
  async hit(key, limits) {
    if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + KEEP_MS);
    return recordUsage(this.ctx.storage, key, limits);
  }

  /** Deletes the day's counts (and, with this compatibility date, the alarm itself). */
  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
