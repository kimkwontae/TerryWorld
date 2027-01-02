/** One opportunity per third distinct result, never carried over to the next screen.
 * Native code also limits actual impressions using the monotonic Android clock.
 */
export class ResultCounter {
  private count = 0;
  private readonly seen = new WeakSet<object>();

  due(result: object): boolean {
    if (this.seen.has(result)) return false;
    this.seen.add(result);
    return ++this.count % 3 === 0;
  }
}
