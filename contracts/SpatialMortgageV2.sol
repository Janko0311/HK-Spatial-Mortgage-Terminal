// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

/**
 * @title SpatialMortgageV2
 * @notice Sepolia teaching simulation with oracle-derived valuation, bounded underwriting,
 *         ETH collateral, internal HKD debt, interest, repayment and liquidation.
 * @dev NOT audited and NOT suitable for mainnet value. HKD amounts are accounting units;
 *      no fiat, stablecoin or title token is transferred.
 */
contract SpatialMortgageV2 {
    enum Region {
        HongKongIsland,
        Kowloon,
        NewTerritories
    }

    enum Status {
        Pending,
        Approved,
        Rejected,
        Cancelled,
        Active,
        Repaid,
        Liquidated
    }

    enum LoanStatus {
        Active,
        Repaid,
        Liquidated
    }

    struct Application {
        uint256 id;
        address applicant;
        Region region;
        uint256 areaSqFt;
        uint256 propertyValueHKD;
        uint256 downPaymentPercent;
        uint256 monthlyIncomeHKD;
        uint256 tenorYears;
        uint256 requestedLoanHKD;
        uint256 approvedLoanHKD;
        uint256 ltvBps;
        uint256 dsrBps;
        uint256 riskScore;
        Status status;
        uint256 submittedAt;
        uint256 updatedAt;
    }

    struct Loan {
        uint256 id;
        uint256 appId;
        address borrower;
        uint256 principalHKD;
        uint256 debtHKD;
        uint256 collateralWei;
        uint256 annualRateBps;
        uint256 openedAt;
        uint256 lastAccruedAt;
        LoanStatus status;
    }

    struct RiskParameters {
        uint256 maxLtvBps;
        uint256 maxDsrBps;
        uint256 maxTenorYears;
        uint256 collateralRatioBps;
        uint256 liquidationThresholdBps;
        uint256 annualRateBps;
    }

    uint256 private constant BPS = 10_000;
    uint256 private constant WAD = 1e18;
    uint256 private constant MIN_AREA_SQFT = 100;
    uint256 private constant MAX_AREA_SQFT = 100_000;
    uint256 private constant MAX_INCOME_HKD = 100_000_000;
    uint256 private constant MAX_LOAN_HKD = 1_000_000_000_000;
    uint256 private constant MAX_PRICE_PER_SQFT = 1_000_000_000;
    uint256 private constant ORACLE_MAX_AGE = 30 days;
    uint256 private constant MAX_PAGE_SIZE = 50;

    address public owner;
    address public pendingOwner;
    address public oracle;
    bool public paused;

    uint256 public nextApplicationId;
    uint256 public nextLoanId;
    uint256 public totalRequestedHKD;
    uint256 public totalApprovedHKD;
    uint256 public totalDebtHKD;
    uint256 public totalLockedCollateralWei;

    RiskParameters public params;

    uint256 public hkdPerEthWad;
    uint256 public oracleUpdatedAt;
    uint256 public hongKongIslandPricePerSqFt;
    uint256 public kowloonPricePerSqFt;
    uint256 public newTerritoriesPricePerSqFt;

    mapping(uint256 => Application) public applications;
    mapping(uint256 => Loan) public loans;
    mapping(address => uint256[]) public applicationsByUser;
    mapping(uint256 => uint256) public borrowerLoanIdByApplication;
    mapping(address => uint256) public activeLoanByBorrower;
    mapping(address => uint256) public availableCollateralWei;

    bool private entered;

    event ApplicationSubmitted(
        uint256 indexed id,
        address indexed applicant,
        Region region,
        uint256 requestedLoanHKD,
        uint256 propertyValueHKD,
        uint256 ltvBps,
        uint256 dsrBps,
        uint256 riskScore,
        uint256 timestamp
    );
    event ApplicationApproved(
        uint256 indexed id,
        address indexed actor,
        address indexed applicant,
        uint256 approvedLoanHKD,
        uint256 ltvBps,
        uint256 dsrBps,
        uint256 riskScore,
        uint256 timestamp
    );
    event ApplicationRejected(uint256 indexed id, address indexed actor, bytes32 reasonCode, uint256 timestamp);
    event ApplicationCancelled(uint256 indexed id, address indexed actor, uint256 timestamp);
    event CollateralDeposited(address indexed user, uint256 amountWei, uint256 totalBalanceWei);
    event CollateralWithdrawn(address indexed user, uint256 amountWei, uint256 totalBalanceWei);
    event LoanIssued(
        uint256 indexed loanId,
        uint256 indexed appId,
        address indexed borrower,
        uint256 principalHKD,
        uint256 collateralWei,
        uint256 timestamp
    );
    event InterestAccrued(uint256 indexed loanId, uint256 interestHKD, uint256 debtHKD, uint256 timestamp);
    event RepaymentMade(
        uint256 indexed loanId,
        address indexed payer,
        uint256 amountWei,
        uint256 hkdApplied,
        uint256 remainingDebtHKD,
        uint256 timestamp
    );
    event LoanRepaid(
        uint256 indexed loanId,
        address indexed borrower,
        uint256 collateralReleasedWei,
        uint256 refundWei,
        uint256 timestamp
    );
    event LoanLiquidated(
        uint256 indexed loanId,
        address indexed liquidator,
        address indexed borrower,
        uint256 debtRepaidHKD,
        uint256 collateralSeizedWei,
        uint256 refundWei,
        uint256 timestamp
    );
    event OracleUpdated(
        address indexed actor,
        uint256 hkdPerEthWad,
        uint256 hongKongIslandPrice,
        uint256 kowloonPrice,
        uint256 newTerritoriesPrice,
        uint256 timestamp
    );
    event OracleAddressUpdated(address indexed actor, address indexed previousOracle, address indexed newOracle);
    event ParametersUpdated(
        address indexed actor,
        uint256 maxLtvBps,
        uint256 maxDsrBps,
        uint256 maxTenorYears,
        uint256 collateralRatioBps,
        uint256 liquidationThresholdBps,
        uint256 annualRateBps
    );
    event Paused(address indexed actor);
    event Unpaused(address indexed actor);
    event OwnershipTransferStarted(address indexed currentOwner, address indexed pendingOwner);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    modifier onlyOracle() {
        require(msg.sender == oracle || msg.sender == owner, "Only oracle can call this function");
        _;
    }

    modifier whenNotPaused() {
        require(!paused, "Contract is paused");
        _;
    }

    modifier nonReentrant() {
        require(!entered, "Reentrant call");
        entered = true;
        _;
        entered = false;
    }

    constructor() {
        owner = msg.sender;
        oracle = msg.sender;
        nextApplicationId = 1;
        nextLoanId = 1;
        params = RiskParameters({
            maxLtvBps: 7_000,
            maxDsrBps: 5_000,
            maxTenorYears: 30,
            collateralRatioBps: 2_000,
            liquidationThresholdBps: 12_000,
            annualRateBps: 500
        });
    }

    function setOracleAddress(address newOracle) external onlyOwner {
        require(newOracle != address(0), "Oracle address invalid");
        address previous = oracle;
        oracle = newOracle;
        emit OracleAddressUpdated(msg.sender, previous, newOracle);
    }

    function setOracle(
        uint256 hkdPerEthWad_,
        uint256 hongKongIslandPrice,
        uint256 kowloonPrice,
        uint256 newTerritoriesPrice
    ) external onlyOracle {
        require(hkdPerEthWad_ >= 1e15 && hkdPerEthWad_ <= 1e24, "HKD/ETH rate out of bounds");
        require(
            hongKongIslandPrice > 0 &&
                kowloonPrice > 0 &&
                newTerritoriesPrice > 0 &&
                hongKongIslandPrice <= MAX_PRICE_PER_SQFT &&
                kowloonPrice <= MAX_PRICE_PER_SQFT &&
                newTerritoriesPrice <= MAX_PRICE_PER_SQFT,
            "Region price out of bounds"
        );
        hkdPerEthWad = hkdPerEthWad_;
        hongKongIslandPricePerSqFt = hongKongIslandPrice;
        kowloonPricePerSqFt = kowloonPrice;
        newTerritoriesPricePerSqFt = newTerritoriesPrice;
        oracleUpdatedAt = block.timestamp;
        emit OracleUpdated(
            msg.sender,
            hkdPerEthWad_,
            hongKongIslandPrice,
            kowloonPrice,
            newTerritoriesPrice,
            block.timestamp
        );
    }

    function setRiskParameters(
        uint256 maxLtvBps_,
        uint256 maxDsrBps_,
        uint256 maxTenorYears_,
        uint256 collateralRatioBps_,
        uint256 liquidationThresholdBps_,
        uint256 annualRateBps_
    ) external onlyOwner {
        require(maxLtvBps_ > 0 && maxLtvBps_ <= BPS, "Max LTV out of bounds");
        require(maxDsrBps_ > 0 && maxDsrBps_ <= BPS, "Max DSR out of bounds");
        require(maxTenorYears_ > 0 && maxTenorYears_ <= 30, "Max tenor out of bounds");
        require(collateralRatioBps_ >= 1_000 && collateralRatioBps_ <= BPS, "Collateral ratio out of bounds");
        require(
            liquidationThresholdBps_ > collateralRatioBps_ && liquidationThresholdBps_ <= 20_000,
            "Liquidation threshold out of bounds"
        );
        require(annualRateBps_ <= 2_000, "Annual rate out of bounds");
        params = RiskParameters({
            maxLtvBps: maxLtvBps_,
            maxDsrBps: maxDsrBps_,
            maxTenorYears: maxTenorYears_,
            collateralRatioBps: collateralRatioBps_,
            liquidationThresholdBps: liquidationThresholdBps_,
            annualRateBps: annualRateBps_
        });
        emit ParametersUpdated(
            msg.sender,
            maxLtvBps_,
            maxDsrBps_,
            maxTenorYears_,
            collateralRatioBps_,
            liquidationThresholdBps_,
            annualRateBps_
        );
    }

    function setPaused(bool value) external onlyOwner {
        paused = value;
        if (value) {
            emit Paused(msg.sender);
        } else {
            emit Unpaused(msg.sender);
        }
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0) && newOwner != owner, "New owner invalid");
        pendingOwner = newOwner;
        emit OwnershipTransferStarted(owner, newOwner);
    }

    function acceptOwnership() external {
        require(msg.sender == pendingOwner, "Not pending owner");
        address previous = owner;
        owner = msg.sender;
        pendingOwner = address(0);
        emit OwnershipTransferred(previous, msg.sender);
    }

    function submitApplication(
        Region region,
        uint256 areaSqFt,
        uint256 downPaymentPercent,
        uint256 monthlyIncomeHKD,
        uint256 tenorYears,
        uint256 requestedLoanHKD
    ) external whenNotPaused returns (uint256 appId) {
        require(uint256(region) <= uint256(Region.NewTerritories), "Region invalid");
        require(areaSqFt >= MIN_AREA_SQFT && areaSqFt <= MAX_AREA_SQFT, "Area out of bounds");
        require(downPaymentPercent <= 100, "Down payment percent invalid");
        require(monthlyIncomeHKD > 0 && monthlyIncomeHKD <= MAX_INCOME_HKD, "Monthly income out of bounds");
        require(tenorYears > 0 && tenorYears <= params.maxTenorYears, "Tenor out of bounds");
        require(requestedLoanHKD > 0 && requestedLoanHKD <= MAX_LOAN_HKD, "Requested loan out of bounds");
        require(_oracleIsFresh(), "Oracle price is stale");

        uint256 propertyValueHKD = _propertyValueHKD(region, areaSqFt);
        require(propertyValueHKD > 0, "Property value must be > 0");

        uint256 effectivePrincipal = (requestedLoanHKD * (100 - downPaymentPercent)) / 100;
        uint256 months = tenorYears * 12;
        uint256 monthlyPayment =
            effectivePrincipal / months + (effectivePrincipal * params.annualRateBps) / (BPS * 12);

        uint256 ltvBps = (effectivePrincipal * BPS) / propertyValueHKD;
        uint256 dsrBps = (monthlyPayment * BPS) / monthlyIncomeHKD;
        require(ltvBps <= params.maxLtvBps, "LTV exceeds demo cap");
        require(dsrBps <= params.maxDsrBps, "DSR exceeds demo cap");
        uint256 riskScore = _riskScore(ltvBps, dsrBps);

        appId = nextApplicationId;
        nextApplicationId += 1;
        applications[appId] = Application({
            id: appId,
            applicant: msg.sender,
            region: region,
            areaSqFt: areaSqFt,
            propertyValueHKD: propertyValueHKD,
            downPaymentPercent: downPaymentPercent,
            monthlyIncomeHKD: monthlyIncomeHKD,
            tenorYears: tenorYears,
            requestedLoanHKD: requestedLoanHKD,
            approvedLoanHKD: 0,
            ltvBps: ltvBps,
            dsrBps: dsrBps,
            riskScore: riskScore,
            status: Status.Pending,
            submittedAt: block.timestamp,
            updatedAt: block.timestamp
        });
        applicationsByUser[msg.sender].push(appId);
        totalRequestedHKD += requestedLoanHKD;

        emit ApplicationSubmitted(
            appId,
            msg.sender,
            region,
            requestedLoanHKD,
            propertyValueHKD,
            ltvBps,
            dsrBps,
            riskScore,
            block.timestamp
        );
    }

    function approveApplication(uint256 appId) external onlyOwner whenNotPaused {
        Application storage app = _requireApplication(appId);
        require(app.status == Status.Pending, "Application not pending");
        require(_oracleIsFresh(), "Oracle price is stale");
        app.status = Status.Approved;
        app.approvedLoanHKD = app.requestedLoanHKD;
        app.updatedAt = block.timestamp;
        totalApprovedHKD += app.approvedLoanHKD;

        emit ApplicationApproved(
            appId,
            msg.sender,
            app.applicant,
            app.approvedLoanHKD,
            app.ltvBps,
            app.dsrBps,
            app.riskScore,
            block.timestamp
        );
    }

    function rejectApplication(uint256 appId, bytes32 reasonCode) external onlyOwner {
        Application storage app = _requireApplication(appId);
        require(app.status == Status.Pending, "Application not pending");
        app.status = Status.Rejected;
        app.updatedAt = block.timestamp;
        emit ApplicationRejected(appId, msg.sender, reasonCode, block.timestamp);
    }

    function cancelApplication(uint256 appId) external {
        Application storage app = _requireApplication(appId);
        require(app.applicant == msg.sender, "Not application owner");
        require(app.status == Status.Pending, "Only pending application can be cancelled");
        app.status = Status.Cancelled;
        app.updatedAt = block.timestamp;
        emit ApplicationCancelled(appId, msg.sender, block.timestamp);
    }

    function depositCollateral() external payable {
        require(msg.value > 0, "Collateral amount must be > 0");
        uint256 balance = availableCollateralWei[msg.sender] + msg.value;
        availableCollateralWei[msg.sender] = balance;
        emit CollateralDeposited(msg.sender, msg.value, balance);
    }

    function withdrawCollateral(uint256 amountWei) external nonReentrant {
        require(amountWei > 0, "Withdrawal amount must be > 0");
        require(availableCollateralWei[msg.sender] >= amountWei, "Insufficient available collateral");
        uint256 activeLoanId = activeLoanByBorrower[msg.sender];
        require(activeLoanId == 0 || loans[activeLoanId].status != LoanStatus.Active, "Active loan exists");

        uint256 balance = availableCollateralWei[msg.sender] - amountWei;
        availableCollateralWei[msg.sender] = balance;
        (bool sent, ) = payable(msg.sender).call{value: amountWei}("");
        require(sent, "ETH transfer failed");
        emit CollateralWithdrawn(msg.sender, amountWei, balance);
    }

    function requiredCollateralWei(uint256 appId) public view returns (uint256) {
        Application storage app = _requireApplication(appId);
        require(app.approvedLoanHKD > 0, "Application not approved");
        require(hkdPerEthWad > 0, "Oracle rate unset");
        uint256 requiredValueHKD = (app.approvedLoanHKD * params.collateralRatioBps) / BPS;
        return (requiredValueHKD * WAD * WAD) / hkdPerEthWad;
    }

    function borrow(uint256 appId) external nonReentrant whenNotPaused {
        Application storage app = _requireApplication(appId);
        require(app.applicant == msg.sender, "Not application owner");
        require(app.status == Status.Approved, "Application not approved");
        require(_oracleIsFresh(), "Oracle price is stale");

        uint256 activeLoanId = activeLoanByBorrower[msg.sender];
        require(activeLoanId == 0 || loans[activeLoanId].status != LoanStatus.Active, "Active loan exists");

        uint256 requiredWei = requiredCollateralWei(appId);
        require(availableCollateralWei[msg.sender] >= requiredWei, "Insufficient collateral");

        availableCollateralWei[msg.sender] -= requiredWei;
        uint256 loanId = nextLoanId;
        nextLoanId += 1;
        loans[loanId] = Loan({
            id: loanId,
            appId: appId,
            borrower: msg.sender,
            principalHKD: app.approvedLoanHKD,
            debtHKD: app.approvedLoanHKD,
            collateralWei: requiredWei,
            annualRateBps: params.annualRateBps,
            openedAt: block.timestamp,
            lastAccruedAt: block.timestamp,
            status: LoanStatus.Active
        });
        borrowerLoanIdByApplication[appId] = loanId;
        activeLoanByBorrower[msg.sender] = loanId;
        totalLockedCollateralWei += requiredWei;
        totalDebtHKD += app.approvedLoanHKD;
        app.status = Status.Active;
        app.updatedAt = block.timestamp;

        emit LoanIssued(loanId, appId, msg.sender, app.approvedLoanHKD, requiredWei, block.timestamp);
    }

    function getLoan(uint256 loanId) external view returns (Loan memory) {
        require(loans[loanId].id != 0, "Loan does not exist");
        return loans[loanId];
    }

    function accrueInterest(uint256 loanId) external nonReentrant {
        uint256 interest = _accrueInterest(loanId);
        if (interest > 0) {
            emit InterestAccrued(loanId, interest, loans[loanId].debtHKD, block.timestamp);
        }
    }

    function loanHealthFactorBps(uint256 loanId) public view returns (uint256) {
        Loan storage loan = _requireLoan(loanId);
        require(loan.status == LoanStatus.Active && loan.debtHKD > 0, "Loan not active");
        require(hkdPerEthWad > 0, "Oracle rate unset");
        uint256 collateralValueHKD = (loan.collateralWei * hkdPerEthWad) / (WAD * WAD);
        return (collateralValueHKD * BPS) / loan.debtHKD;
    }

    function repayETH(uint256 loanId) external payable nonReentrant {
        require(msg.value > 0, "Repayment amount must be > 0");
        Loan storage loan = _requireLoan(loanId);
        require(loan.status == LoanStatus.Active, "Loan not active");
        require(msg.sender == loan.borrower, "Not loan borrower");
        require(hkdPerEthWad > 0, "Oracle rate unset");

        _accrueInterest(loanId);
        uint256 debt = loan.debtHKD;
        uint256 hkdApplied = (msg.value * hkdPerEthWad) / (WAD * WAD);
        require(hkdApplied > 0, "Repayment too small");

        uint256 refundWei = 0;
        uint256 collateralReleasedWei = 0;
        if (hkdApplied >= debt) {
            uint256 neededWei = (debt * WAD * WAD) / hkdPerEthWad;
            refundWei = msg.value - neededWei;
            collateralReleasedWei = loan.collateralWei;
            hkdApplied = debt;
            loan.debtHKD = 0;
            loan.collateralWei = 0;
            loan.status = LoanStatus.Repaid;
            applications[loan.appId].status = Status.Repaid;
            applications[loan.appId].updatedAt = block.timestamp;
            activeLoanByBorrower[msg.sender] = 0;
            availableCollateralWei[msg.sender] += collateralReleasedWei;
            totalLockedCollateralWei -= collateralReleasedWei;
        } else {
            loan.debtHKD = debt - hkdApplied;
        }
        totalDebtHKD -= hkdApplied;

        emit RepaymentMade(loanId, msg.sender, msg.value, hkdApplied, loan.debtHKD, block.timestamp);
        if (loan.status == LoanStatus.Repaid) {
            emit LoanRepaid(loanId, msg.sender, collateralReleasedWei, refundWei, block.timestamp);
        }
        if (refundWei > 0) {
            (bool sent, ) = payable(msg.sender).call{value: refundWei}("");
            require(sent, "ETH refund failed");
        }
    }

    function liquidate(uint256 loanId) external payable nonReentrant whenNotPaused {
        require(msg.value > 0, "Liquidation payment must be > 0");
        Loan storage loan = _requireLoan(loanId);
        require(loan.status == LoanStatus.Active, "Loan not active");
        require(_oracleIsFresh(), "Oracle price is stale");

        _accrueInterest(loanId);
        uint256 debt = loan.debtHKD;
        uint256 collateralWei = loan.collateralWei;
        uint256 collateralValueHKD = (collateralWei * hkdPerEthWad) / (WAD * WAD);
        require(collateralValueHKD * BPS < debt * params.liquidationThresholdBps, "Loan is healthy");

        uint256 neededWei = (debt * WAD * WAD) / hkdPerEthWad;
        require(msg.value >= neededWei, "Insufficient liquidation ETH");
        uint256 refundWei = msg.value - neededWei;

        loan.debtHKD = 0;
        loan.collateralWei = 0;
        loan.status = LoanStatus.Liquidated;
        applications[loan.appId].status = Status.Liquidated;
        applications[loan.appId].updatedAt = block.timestamp;
        activeLoanByBorrower[loan.borrower] = 0;
        totalDebtHKD -= debt;
        totalLockedCollateralWei -= collateralWei;

        emit LoanLiquidated(
            loanId,
            msg.sender,
            loan.borrower,
            debt,
            collateralWei,
            refundWei,
            block.timestamp
        );
        (bool sentCollateral, ) = payable(msg.sender).call{value: collateralWei}("");
        require(sentCollateral, "Collateral transfer failed");
        if (refundWei > 0) {
            (bool sentRefund, ) = payable(msg.sender).call{value: refundWei}("");
            require(sentRefund, "ETH refund failed");
        }
    }

    function getApplications(uint256 fromId, uint256 toId) external view returns (Application[] memory rows) {
        require(fromId > 0 && fromId <= toId, "Invalid range");
        require(toId - fromId + 1 <= MAX_PAGE_SIZE, "Page too large");
        require(toId < nextApplicationId, "Range beyond last application");
        uint256 length = toId - fromId + 1;
        rows = new Application[](length);
        for (uint256 i = 0; i < length; i++) {
            rows[i] = applications[fromId + i];
        }
    }

    function getUserApplicationIdsPage(
        address user,
        uint256 offset,
        uint256 limit
    ) external view returns (uint256[] memory ids) {
        require(limit > 0 && limit <= MAX_PAGE_SIZE, "Invalid page size");
        uint256[] storage all = applicationsByUser[user];
        if (offset >= all.length) return new uint256[](0);
        uint256 remaining = all.length - offset;
        uint256 length = remaining < limit ? remaining : limit;
        ids = new uint256[](length);
        for (uint256 i = 0; i < length; i++) {
            ids[i] = all[offset + i];
        }
    }

    function portfolioTotals()
        external
        view
        returns (
            uint256 totalApplications,
            uint256 requestedHKD,
            uint256 approvedHKD,
            uint256 debtHKD,
            uint256 lockedCollateralWei
        )
    {
        return (
            nextApplicationId - 1,
            totalRequestedHKD,
            totalApprovedHKD,
            totalDebtHKD,
            totalLockedCollateralWei
        );
    }

    function oracleIsFresh() external view returns (bool) {
        return _oracleIsFresh();
    }

    function _oracleIsFresh() private view returns (bool) {
        return
            hkdPerEthWad > 0 &&
            hongKongIslandPricePerSqFt > 0 &&
            kowloonPricePerSqFt > 0 &&
            newTerritoriesPricePerSqFt > 0 &&
            block.timestamp - oracleUpdatedAt <= ORACLE_MAX_AGE;
    }

    function _propertyValueHKD(Region region, uint256 areaSqFt) private view returns (uint256) {
        uint256 price = region == Region.HongKongIsland
            ? hongKongIslandPricePerSqFt
            : (region == Region.Kowloon ? kowloonPricePerSqFt : newTerritoriesPricePerSqFt);
        return price * areaSqFt;
    }

    function _riskScore(uint256 ltvBps, uint256 dsrBps) private view returns (uint256) {
        if (ltvBps >= (params.maxLtvBps * 90) / 100 || dsrBps >= (params.maxDsrBps * 90) / 100) {
            return 3;
        }
        if (ltvBps >= (params.maxLtvBps * 70) / 100 || dsrBps >= (params.maxDsrBps * 70) / 100) {
            return 2;
        }
        return 1;
    }

    function _requireApplication(uint256 appId) private view returns (Application storage app) {
        app = applications[appId];
        require(app.id != 0, "Application does not exist");
    }

    function _requireLoan(uint256 loanId) private view returns (Loan storage loan) {
        loan = loans[loanId];
        require(loan.id != 0, "Loan does not exist");
    }

    function _accrueInterest(uint256 loanId) private returns (uint256 interest) {
        Loan storage loan = _requireLoan(loanId);
        if (loan.status != LoanStatus.Active || loan.debtHKD == 0) return 0;
        uint256 elapsed = block.timestamp - loan.lastAccruedAt;
        if (elapsed == 0) return 0;
        interest = (loan.debtHKD * loan.annualRateBps * elapsed) / (BPS * 365 days);
        loan.lastAccruedAt = block.timestamp;
        if (interest > 0) {
            loan.debtHKD += interest;
            totalDebtHKD += interest;
        }
    }
}
