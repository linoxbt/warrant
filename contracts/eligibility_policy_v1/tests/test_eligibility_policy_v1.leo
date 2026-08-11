import eligibility_policy_v1.aleo;

// Fixed depth-3 (8-leaf) tree over leaves [1field..8field], built by hashing
// each leaf then combining pairwise with hash_pair (order-independent
// Poseidon2 over the sorted pair) up to the root. Values below were computed
// once via the same hash_pair/leaf_hash logic (see docs/leo-syntax-notes.md)
// and are fixed test fixtures, not derived at test time.
program test_eligibility_policy_v1.aleo {
    @noupgrade
    constructor() {}

    @test
    fn test_valid_member_passes() {
        let path: eligibility_policy_v1.aleo::MerklePath3 = eligibility_policy_v1.aleo::MerklePath3 {
            s0: 5258661752289000477663129782554657586360732478624265515015070510132199056883field,
            s1: 4157232197928208131196036323414783429712980932783469297391015877016128615303field,
            s2: 2348880982868806448476057652141576857609110211269977393586582288074054848032field,
        };
        let result: (bool, field, field) = eligibility_policy_v1.aleo::check_eligibility(
            1field,
            99field,
            path,
            6616962376568824759942647338315367369430374029544032770393147710234103094358field,
            true,
            1field,
        );
        assert_eq(result.0, true);
    }

    @test
    fn test_non_member_fails() {
        let path: eligibility_policy_v1.aleo::MerklePath3 = eligibility_policy_v1.aleo::MerklePath3 {
            s0: 5258661752289000477663129782554657586360732478624265515015070510132199056883field,
            s1: 4157232197928208131196036323414783429712980932783469297391015877016128615303field,
            s2: 2348880982868806448476057652141576857609110211269977393586582288074054848032field,
        };
        let result: (bool, field, field) = eligibility_policy_v1.aleo::check_eligibility(
            999field,
            99field,
            path,
            6616962376568824759942647338315367369430374029544032770393147710234103094358field,
            false,
            1field,
        );
        assert_eq(result.0, false);
    }

    @test
    @should_fail
    fn test_lying_fails() {
        let path: eligibility_policy_v1.aleo::MerklePath3 = eligibility_policy_v1.aleo::MerklePath3 {
            s0: 5258661752289000477663129782554657586360732478624265515015070510132199056883field,
            s1: 4157232197928208131196036323414783429712980932783469297391015877016128615303field,
            s2: 2348880982868806448476057652141576857609110211269977393586582288074054848032field,
        };
        eligibility_policy_v1.aleo::check_eligibility(
            999field,
            99field,
            path,
            6616962376568824759942647338315367369430374029544032770393147710234103094358field,
            true,
            1field,
        );
    }
}
