export function bannerDue(resultsThisSession: number): boolean {
  return resultsThisSession > 0 && resultsThisSession % 3 === 0;
}
