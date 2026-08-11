import threshold_policy_v1.aleo;

program test_threshold_policy_v1.aleo {
    @noupgrade
    constructor() {}

    @test
    fn test_within_range_declares_pass() {
        let result: (bool, field, field) = threshold_policy_v1.aleo::check_threshold(
            65000u64, 1field, 30000u64, 120000u64, true, 999field,
        );
        assert_eq(result.0, true);
    }

    @test
    fn test_at_min_boundary_passes() {
        let result: (bool, field, field) = threshold_policy_v1.aleo::check_threshold(
            30000u64, 1field, 30000u64, 120000u64, true, 999field,
        );
        assert_eq(result.0, true);
    }

    @test
    fn test_at_max_boundary_passes() {
        let result: (bool, field, field) = threshold_policy_v1.aleo::check_threshold(
            120000u64, 1field, 30000u64, 120000u64, true, 999field,
        );
        assert_eq(result.0, true);
    }

    @test
    fn test_below_min_declares_fail() {
        let result: (bool, field, field) = threshold_policy_v1.aleo::check_threshold(
            18000u64, 1field, 30000u64, 120000u64, false, 999field,
        );
        assert_eq(result.0, false);
    }

    @test
    fn test_above_max_declares_fail() {
        let result: (bool, field, field) = threshold_policy_v1.aleo::check_threshold(
            130000u64, 1field, 30000u64, 120000u64, false, 999field,
        );
        assert_eq(result.0, false);
    }

    // A prover who lies about the outcome cannot even produce a valid execution —
    // assert_eq inside check_threshold rejects a declared_pass that doesn't match
    // the actual comparison. This is the mechanism behind the tamper-detection demo.
    @test
    @should_fail
    fn test_lying_about_outcome_fails() {
        threshold_policy_v1.aleo::check_threshold(
            18000u64, 1field, 30000u64, 120000u64, true, 999field,
        );
    }

    @test
    fn test_policy_hash_is_echoed() {
        let result: (bool, field, field) = threshold_policy_v1.aleo::check_threshold(
            65000u64, 1field, 30000u64, 120000u64, true, 999field,
        );
        assert_eq(result.2, 999field);
    }
}
