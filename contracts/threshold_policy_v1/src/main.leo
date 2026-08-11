// Pattern A: threshold / range check.
// Proves that a private value falls within a publicly certified [min_bound, max_bound]
// range, without revealing the value itself. Also binds the private value to a public
// commitment (so the SDK can later reference "this exact private input" without storing
// it) and echoes the certified policy_hash so the output can be checked against the
// policy registry off-chain.
struct CommitmentInput {
    applicant_value: u64,
    salt: field,
}

program threshold_policy_v1.aleo {
    @noupgrade
    constructor() {}

    fn check_threshold(
        applicant_value: u64,
        salt: field,
        public min_bound: u64,
        public max_bound: u64,
        public declared_pass: bool,
        public policy_hash: field,
    ) -> (public bool, public field, public field) {
        let actual_pass: bool = applicant_value >= min_bound && applicant_value <= max_bound;
        assert_eq(actual_pass, declared_pass);

        let commitment_input: CommitmentInput = CommitmentInput { applicant_value, salt };
        let input_commitment: field = Poseidon2::hash_to_field(commitment_input);

        return (declared_pass, input_commitment, policy_hash);
    }
}
