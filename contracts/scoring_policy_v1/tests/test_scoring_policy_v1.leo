import scoring_policy_v1.aleo;

// weights {2,3,1,4}, bounds {50,100,200}
program test_scoring_policy_v1.aleo {
    @noupgrade
    constructor() {}

    @test
    fn test_bucket0() {
        let factors: scoring_policy_v1.aleo::Factors = scoring_policy_v1.aleo::Factors { f0: 2u32, f1: 2u32, f2: 2u32, f3: 2u32 };
        let weights: scoring_policy_v1.aleo::Weights = scoring_policy_v1.aleo::Weights { w0: 2u32, w1: 3u32, w2: 1u32, w3: 4u32 };
        let bounds: scoring_policy_v1.aleo::BucketBounds = scoring_policy_v1.aleo::BucketBounds { b0: 50u64, b1: 100u64, b2: 200u64 };
        let result: (u8, field, field) = scoring_policy_v1.aleo::check_score(factors, 1field, weights, bounds, 0u8, 1field);
        assert_eq(result.0, 0u8);
    }

    @test
    fn test_bucket3() {
        let factors: scoring_policy_v1.aleo::Factors = scoring_policy_v1.aleo::Factors { f0: 50u32, f1: 20u32, f2: 20u32, f3: 20u32 };
        let weights: scoring_policy_v1.aleo::Weights = scoring_policy_v1.aleo::Weights { w0: 2u32, w1: 3u32, w2: 1u32, w3: 4u32 };
        let bounds: scoring_policy_v1.aleo::BucketBounds = scoring_policy_v1.aleo::BucketBounds { b0: 50u64, b1: 100u64, b2: 200u64 };
        let result: (u8, field, field) = scoring_policy_v1.aleo::check_score(factors, 1field, weights, bounds, 3u8, 1field);
        assert_eq(result.0, 3u8);
    }

    @test
    @should_fail
    fn test_lying_fails() {
        let factors: scoring_policy_v1.aleo::Factors = scoring_policy_v1.aleo::Factors { f0: 2u32, f1: 2u32, f2: 2u32, f3: 2u32 };
        let weights: scoring_policy_v1.aleo::Weights = scoring_policy_v1.aleo::Weights { w0: 2u32, w1: 3u32, w2: 1u32, w3: 4u32 };
        let bounds: scoring_policy_v1.aleo::BucketBounds = scoring_policy_v1.aleo::BucketBounds { b0: 50u64, b1: 100u64, b2: 200u64 };
        scoring_policy_v1.aleo::check_score(factors, 1field, weights, bounds, 3u8, 1field);
    }
}
