// Pattern C: bounded weighted score.
// Proves that K=4 private factors, combined via a public certified weighting
// formula, produce the declared score bucket — without revealing the
// individual factors or the raw weighted sum, only which bucket it falls in.
export struct Factors {
    f0: u32,
    f1: u32,
    f2: u32,
    f3: u32,
}

export struct Weights {
    w0: u32,
    w1: u32,
    w2: u32,
    w3: u32,
}

export struct BucketBounds {
    b0: u64,
    b1: u64,
    b2: u64,
}

struct CommitmentInput {
    f0: u32,
    f1: u32,
    f2: u32,
    f3: u32,
    salt: field,
}

program scoring_policy_v1.aleo {
    @noupgrade
    constructor() {}

    fn check_score(
        factors: Factors,
        salt: field,
        public weights: Weights,
        public bounds: BucketBounds,
        public declared_bucket: u8,
        public policy_hash: field,
    ) -> (public u8, public field, public field) {
        let sum: u64 = (factors.f0 as u64) * (weights.w0 as u64)
            + (factors.f1 as u64) * (weights.w1 as u64)
            + (factors.f2 as u64) * (weights.w2 as u64)
            + (factors.f3 as u64) * (weights.w3 as u64);

        let actual_bucket: u8 = sum < bounds.b0 ? 0u8 : (sum < bounds.b1 ? 1u8 : (sum < bounds.b2 ? 2u8 : 3u8));
        assert_eq(actual_bucket, declared_bucket);

        let commitment_input: CommitmentInput = CommitmentInput {
            f0: factors.f0, f1: factors.f1, f2: factors.f2, f3: factors.f3, salt,
        };
        let input_commitment: field = Poseidon2::hash_to_field(commitment_input);

        return (declared_bucket, input_commitment, policy_hash);
    }
}
