// Pattern B: categorical eligibility / set-membership check.
// Proves that a private category value is a member of a publicly certified
// approved set, committed as a Merkle root, without revealing which member
// it is. The tree uses an order-independent pairwise combine (hash(min, max)
// of the two children) so no left/right position bits are needed in the
// witness — membership is proved purely by recomputing the root from the
// leaf and its sibling path.
struct CommitmentInput {
    leaf_value: field,
    salt: field,
}

struct PairInput {
    lo: field,
    hi: field,
}

// Depth-3 tree: 8 leaves. Small on purpose — enough to demo a real "approved
// jurisdiction list" without inflating constraint count for the hackathon.
export struct MerklePath3 {
    s0: field,
    s1: field,
    s2: field,
}

fn hash_pair(a: field, b: field) -> field {
    let lo: field = a < b ? a : b;
    let hi: field = a < b ? b : a;
    return Poseidon2::hash_to_field(PairInput { lo, hi });
}

program eligibility_policy_v1.aleo {
    @noupgrade
    constructor() {}

    // Tree-building utilities, exposed as real entry points so off-chain
    // tooling (the SDK's tree builder) computes tree/path values with the
    // exact same hash logic check_eligibility uses to recompute the root —
    // no separate JS implementation to keep in sync (see docs/leo-syntax-notes.md).
    fn leaf_hash(x: field) -> field {
        return Poseidon2::hash_to_field(x);
    }

    fn pair_hash(a: field, b: field) -> field {
        return hash_pair(a, b);
    }

    fn check_eligibility(
        leaf_value: field,
        salt: field,
        path: MerklePath3,
        public merkle_root: field,
        public declared_eligible: bool,
        public policy_hash: field,
    ) -> (public bool, public field, public field) {
        let leaf_hash: field = Poseidon2::hash_to_field(leaf_value);

        let n1: field = hash_pair(leaf_hash, path.s0);
        let n2: field = hash_pair(n1, path.s1);
        let computed_root: field = hash_pair(n2, path.s2);

        let actual_eligible: bool = computed_root == merkle_root;
        assert_eq(actual_eligible, declared_eligible);

        let commitment_input: CommitmentInput = CommitmentInput { leaf_value, salt };
        let input_commitment: field = Poseidon2::hash_to_field(commitment_input);

        return (declared_eligible, input_commitment, policy_hash);
    }
}
