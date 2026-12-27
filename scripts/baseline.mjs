// Reproduce the initial probe. It is a weak comparator, only meant to
// illustrate why words such as "refund" alone cannot decide a review.
export const keyword = (line) => /(?:\S+@\S+\.\S+|discount|voucher|refund)/i.test(line);
