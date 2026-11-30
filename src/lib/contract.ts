export const SPATIAL_MORTGAGE_ABI = [
    {
      "inputs": [],
      "stateMutability": "nonpayable",
      "type": "constructor"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "id",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "actor",
          "type": "address"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "applicant",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "approvedLoanHKD",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "ltvBps",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "dsrBps",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "riskScore",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "ApplicationApproved",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "id",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "actor",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "ApplicationCancelled",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "id",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "actor",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "bytes32",
          "name": "reasonCode",
          "type": "bytes32"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "ApplicationRejected",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "id",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "applicant",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "enum SpatialMortgageV2.Region",
          "name": "region",
          "type": "uint8"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "requestedLoanHKD",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "propertyValueHKD",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "ltvBps",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "dsrBps",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "riskScore",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "ApplicationSubmitted",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "user",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "amountWei",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "totalBalanceWei",
          "type": "uint256"
        }
      ],
      "name": "CollateralDeposited",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "user",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "amountWei",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "totalBalanceWei",
          "type": "uint256"
        }
      ],
      "name": "CollateralWithdrawn",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "loanId",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "interestHKD",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "debtHKD",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "InterestAccrued",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "loanId",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "appId",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "borrower",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "principalHKD",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "collateralWei",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "LoanIssued",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "loanId",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "liquidator",
          "type": "address"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "borrower",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "debtRepaidHKD",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "collateralSeizedWei",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "refundWei",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "LoanLiquidated",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "loanId",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "borrower",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "collateralReleasedWei",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "refundWei",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "LoanRepaid",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "actor",
          "type": "address"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "previousOracle",
          "type": "address"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "newOracle",
          "type": "address"
        }
      ],
      "name": "OracleAddressUpdated",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "actor",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "hkdPerEthWad",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "hongKongIslandPrice",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "kowloonPrice",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "newTerritoriesPrice",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "OracleUpdated",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "currentOwner",
          "type": "address"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "pendingOwner",
          "type": "address"
        }
      ],
      "name": "OwnershipTransferStarted",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "previousOwner",
          "type": "address"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "newOwner",
          "type": "address"
        }
      ],
      "name": "OwnershipTransferred",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "actor",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "maxLtvBps",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "maxDsrBps",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "maxTenorYears",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "collateralRatioBps",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "liquidationThresholdBps",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "annualRateBps",
          "type": "uint256"
        }
      ],
      "name": "ParametersUpdated",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "actor",
          "type": "address"
        }
      ],
      "name": "Paused",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "uint256",
          "name": "loanId",
          "type": "uint256"
        },
        {
          "indexed": true,
          "internalType": "address",
          "name": "payer",
          "type": "address"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "amountWei",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "hkdApplied",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "remainingDebtHKD",
          "type": "uint256"
        },
        {
          "indexed": false,
          "internalType": "uint256",
          "name": "timestamp",
          "type": "uint256"
        }
      ],
      "name": "RepaymentMade",
      "type": "event"
    },
    {
      "anonymous": false,
      "inputs": [
        {
          "indexed": true,
          "internalType": "address",
          "name": "actor",
          "type": "address"
        }
      ],
      "name": "Unpaused",
      "type": "event"
    },
    {
      "inputs": [],
      "name": "acceptOwnership",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "loanId",
          "type": "uint256"
        }
      ],
      "name": "accrueInterest",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "",
          "type": "address"
        }
      ],
      "name": "activeLoanByBorrower",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "name": "applications",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "id",
          "type": "uint256"
        },
        {
          "internalType": "address",
          "name": "applicant",
          "type": "address"
        },
        {
          "internalType": "enum SpatialMortgageV2.Region",
          "name": "region",
          "type": "uint8"
        },
        {
          "internalType": "uint256",
          "name": "areaSqFt",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "propertyValueHKD",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "downPaymentPercent",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "monthlyIncomeHKD",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "tenorYears",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "requestedLoanHKD",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "approvedLoanHKD",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "ltvBps",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "dsrBps",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "riskScore",
          "type": "uint256"
        },
        {
          "internalType": "enum SpatialMortgageV2.Status",
          "name": "status",
          "type": "uint8"
        },
        {
          "internalType": "uint256",
          "name": "submittedAt",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "updatedAt",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "",
          "type": "address"
        },
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "name": "applicationsByUser",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "appId",
          "type": "uint256"
        }
      ],
      "name": "approveApplication",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "",
          "type": "address"
        }
      ],
      "name": "availableCollateralWei",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "appId",
          "type": "uint256"
        }
      ],
      "name": "borrow",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "name": "borrowerLoanIdByApplication",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "appId",
          "type": "uint256"
        }
      ],
      "name": "cancelApplication",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "depositCollateral",
      "outputs": [],
      "stateMutability": "payable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "fromId",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "toId",
          "type": "uint256"
        }
      ],
      "name": "getApplications",
      "outputs": [
        {
          "components": [
            {
              "internalType": "uint256",
              "name": "id",
              "type": "uint256"
            },
            {
              "internalType": "address",
              "name": "applicant",
              "type": "address"
            },
            {
              "internalType": "enum SpatialMortgageV2.Region",
              "name": "region",
              "type": "uint8"
            },
            {
              "internalType": "uint256",
              "name": "areaSqFt",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "propertyValueHKD",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "downPaymentPercent",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "monthlyIncomeHKD",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "tenorYears",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "requestedLoanHKD",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "approvedLoanHKD",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "ltvBps",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "dsrBps",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "riskScore",
              "type": "uint256"
            },
            {
              "internalType": "enum SpatialMortgageV2.Status",
              "name": "status",
              "type": "uint8"
            },
            {
              "internalType": "uint256",
              "name": "submittedAt",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "updatedAt",
              "type": "uint256"
            }
          ],
          "internalType": "struct SpatialMortgageV2.Application[]",
          "name": "rows",
          "type": "tuple[]"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "loanId",
          "type": "uint256"
        }
      ],
      "name": "getLoan",
      "outputs": [
        {
          "components": [
            {
              "internalType": "uint256",
              "name": "id",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "appId",
              "type": "uint256"
            },
            {
              "internalType": "address",
              "name": "borrower",
              "type": "address"
            },
            {
              "internalType": "uint256",
              "name": "principalHKD",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "debtHKD",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "collateralWei",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "annualRateBps",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "openedAt",
              "type": "uint256"
            },
            {
              "internalType": "uint256",
              "name": "lastAccruedAt",
              "type": "uint256"
            },
            {
              "internalType": "enum SpatialMortgageV2.LoanStatus",
              "name": "status",
              "type": "uint8"
            }
          ],
          "internalType": "struct SpatialMortgageV2.Loan",
          "name": "",
          "type": "tuple"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "user",
          "type": "address"
        },
        {
          "internalType": "uint256",
          "name": "offset",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "limit",
          "type": "uint256"
        }
      ],
      "name": "getUserApplicationIdsPage",
      "outputs": [
        {
          "internalType": "uint256[]",
          "name": "ids",
          "type": "uint256[]"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "hkdPerEthWad",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "hongKongIslandPricePerSqFt",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "kowloonPricePerSqFt",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "loanId",
          "type": "uint256"
        }
      ],
      "name": "liquidate",
      "outputs": [],
      "stateMutability": "payable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "loanId",
          "type": "uint256"
        }
      ],
      "name": "loanHealthFactorBps",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "name": "loans",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "id",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "appId",
          "type": "uint256"
        },
        {
          "internalType": "address",
          "name": "borrower",
          "type": "address"
        },
        {
          "internalType": "uint256",
          "name": "principalHKD",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "debtHKD",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "collateralWei",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "annualRateBps",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "openedAt",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "lastAccruedAt",
          "type": "uint256"
        },
        {
          "internalType": "enum SpatialMortgageV2.LoanStatus",
          "name": "status",
          "type": "uint8"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "newTerritoriesPricePerSqFt",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "nextApplicationId",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "nextLoanId",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "oracle",
      "outputs": [
        {
          "internalType": "address",
          "name": "",
          "type": "address"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "oracleIsFresh",
      "outputs": [
        {
          "internalType": "bool",
          "name": "",
          "type": "bool"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "oracleUpdatedAt",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "owner",
      "outputs": [
        {
          "internalType": "address",
          "name": "",
          "type": "address"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "params",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "maxLtvBps",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "maxDsrBps",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "maxTenorYears",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "collateralRatioBps",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "liquidationThresholdBps",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "annualRateBps",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "paused",
      "outputs": [
        {
          "internalType": "bool",
          "name": "",
          "type": "bool"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "pendingOwner",
      "outputs": [
        {
          "internalType": "address",
          "name": "",
          "type": "address"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "portfolioTotals",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "totalApplications",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "requestedHKD",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "approvedHKD",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "debtHKD",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "lockedCollateralWei",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "appId",
          "type": "uint256"
        },
        {
          "internalType": "bytes32",
          "name": "reasonCode",
          "type": "bytes32"
        }
      ],
      "name": "rejectApplication",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "loanId",
          "type": "uint256"
        }
      ],
      "name": "repayETH",
      "outputs": [],
      "stateMutability": "payable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "appId",
          "type": "uint256"
        }
      ],
      "name": "requiredCollateralWei",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "hkdPerEthWad_",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "hongKongIslandPrice",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "kowloonPrice",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "newTerritoriesPrice",
          "type": "uint256"
        }
      ],
      "name": "setOracle",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "newOracle",
          "type": "address"
        }
      ],
      "name": "setOracleAddress",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "bool",
          "name": "value",
          "type": "bool"
        }
      ],
      "name": "setPaused",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "maxLtvBps_",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "maxDsrBps_",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "maxTenorYears_",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "collateralRatioBps_",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "liquidationThresholdBps_",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "annualRateBps_",
          "type": "uint256"
        }
      ],
      "name": "setRiskParameters",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "enum SpatialMortgageV2.Region",
          "name": "region",
          "type": "uint8"
        },
        {
          "internalType": "uint256",
          "name": "areaSqFt",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "downPaymentPercent",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "monthlyIncomeHKD",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "tenorYears",
          "type": "uint256"
        },
        {
          "internalType": "uint256",
          "name": "requestedLoanHKD",
          "type": "uint256"
        }
      ],
      "name": "submitApplication",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "appId",
          "type": "uint256"
        }
      ],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "totalApprovedHKD",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "totalDebtHKD",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "totalLockedCollateralWei",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "totalRequestedHKD",
      "outputs": [
        {
          "internalType": "uint256",
          "name": "",
          "type": "uint256"
        }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "address",
          "name": "newOwner",
          "type": "address"
        }
      ],
      "name": "transferOwnership",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        {
          "internalType": "uint256",
          "name": "amountWei",
          "type": "uint256"
        }
      ],
      "name": "withdrawCollateral",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    }
  ] as const

export const SPATIAL_MORTGAGE_BYTECODE = '0x60803460bb575f8054336001600160a01b031991821681179092556002805490911690911790556001600381905560045560c081018181106001600160401b0382111760a7576101f49160a091604052611b5881526113886020820152601e60408201526107d06060820152612ee060808201520152611b58600955611388600a55601e600b556107d0600c55612ee0600d556101f4600e556040516133ac90816100c08239f35b634e487b7160e01b5f52604160045260245ffd5b5f80fdfe60806040526004361015610011575f80fd5b5f3560e01c806312a9843a14612a8957806316c38b3c146129e75780631afaad01146129c3578063213fbf1b146128bb5780632247463e1461256a5780633985b10e146125445780633d33158614612463578063415f12401461211c57806341702a1614611d4b57806347d27d2d14611d215780634c69c00f14611c63578063504006ca14611b075780635c975abb14611ae25780636112fe2e1461190f578063625338cb146118f25780636490b00a146118ba5780636f7581401461180c578063701c08f4146115f357806379ba50971461154d5780637adf764d1461123a5780637dc0d1d0146112125780637f03970d146111ba578063844c71e71461119d57806387c514591461118057806389ded851146111635780638b1be013146111465780638da5cb5b1461111f578063aa22fa4214611102578063ac36f8b1146110e5578063b3bfb3ed146110c8578063b635a771146110ab578063baa9dd0d1461103e578063c5ebeaec14610d56578063cff0ab9614610d0a578063dfefadff14610c10578063e007cc9c14610bf3578063e0dc175014610b5a578063e1ec3c6814610ab8578063e30c397814610a90578063e845521514610a41578063edddb9a0146103cd578063f2fde38b1461030a578063f6ccc9a0146102ed578063fb3079da146102445763fd02b7a514610208575f80fd5b34610240576020366003190112610240576001600160a01b03610229612b3d565b165f526018602052602060405f2054604051908152f35b5f80fd5b346102405760403660031901126102405760043561026c60018060a01b035f54163314612c2b565b610275816131d5565b600c810160ff81541660078110156102d9576102919015612cc2565b600260ff19825416179055600e429101556040519060243582524260208301527ff459c930e10d85a173c3888eded26e9bd3ecfdb36d2c999822ff1f0cdbd6d12d60403393a3005b634e487b7160e01b5f52602160045260245ffd5b34610240575f366003190112610240576020600754604051908152f35b3461024057602036600319011261024057610323612b3d565b5f546001600160a01b03169061033a338314612c2b565b6001600160a01b031690811515806103c3575b1561038a57600180546001600160a01b031916831790557f38d16b8cac22d99fc7c124b9cd0de2d3fa1faef420bfe791d8c362d765e227005f80a3005b60405162461bcd60e51b815260206004820152601160248201527013995dc81bdddb995c881a5b9d985b1a59607a1b6044820152606490fd5b508082141561034d565b346102405760c036600319011261024057600435600381101561024057602435906044359060643560843560a4359461040e60ff60025460a01c1615612c81565b61041784612b26565b60028411610a0b576064811015806109fe575b156109c4576064851161097f5782151580610971575b1561092c57811590811580610920575b156108e557861515806108d6575b156108915761047361046e61317f565b612d0e565b61047c85612b26565b846108685761048e816011545b612bfa565b908115610823578660640360648111610797576104ad6064918a612bfa565b0492600c850290858204600c141715610797576104cd6104e49185612c0d565b6201d4c06104dd600e5487612bfa565b0490612d52565b926127108102908082046127101490151715610797578261050491612c0d565b926127108102908082046127101490151715610797578561052491612c0d565b9360095484116107e757600a5485116107ab5761054185856132d0565b956003549860018a01808b116107975760035561055c612da9565b928a8452602084019433865260408501956105768c612b26565b8b875260608601918252608086019288845260a0870194855260c0870195865260e08701528d6101008701525f61012087015288610140870152896101608701528a6101808701525f6101a0870152426101c0870152426101e08701528c5f52601460205260405f209686518855600188019160018060a01b039060018060a01b03905116166bffffffffffffffffffffffff60a01b8354161782555161061c81612b26565b61062581612b26565b815460ff60a01b191660a09190911b60ff60a01b1617905551600286015551600385015551600484015551600583015560e0810151600683015561010081015160078084019190915561012082015160088401556101408201516009840155610160820151600a840155610180820151600b8401556101a0820151600c84019290918210156102d957600e926101e09260ff801983541691161790556101c0810151600d8501550151910155335f52601660205260405f209687549768010000000000000000891015610783578861070491600160209b018155612b53565b81549060031b9089821b915f19901b191617905561072481600554612d52565b6005556040519561073481612b26565b86528786015260408501526060840152608083015260a08201524260c0820152817f6e565a6a4ae1259b979562f7775ae88006614762de3e54e926f4d0d6dec1e54460e03393a3604051908152f35b634e487b7160e01b5f52604160045260245ffd5b634e487b7160e01b5f52601160045260245ffd5b60405162461bcd60e51b8152602060048201526014602482015273044535220657863656564732064656d6f206361760641b6044820152606490fd5b60405162461bcd60e51b815260206004820152601460248201527304c545620657863656564732064656d6f206361760641b6044820152606490fd5b60405162461bcd60e51b815260206004820152601a60248201527f50726f70657274792076616c7565206d757374206265203e20300000000000006044820152606490fd5b61087185612b26565b600185036108855761048e81601254612bfa565b61048e81601354612bfa565b60405162461bcd60e51b815260206004820152601c60248201527f526571756573746564206c6f616e206f7574206f6620626f756e6473000000006044820152606490fd5b5064e8d4a5100087111561045e565b60405162461bcd60e51b815260206004820152601360248201527254656e6f72206f7574206f6620626f756e647360681b6044820152606490fd5b50600b54831115610450565b60405162461bcd60e51b815260206004820152601c60248201527f4d6f6e74686c7920696e636f6d65206f7574206f6620626f756e6473000000006044820152606490fd5b506305f5e100831115610440565b60405162461bcd60e51b815260206004820152601c60248201527f446f776e207061796d656e742070657263656e7420696e76616c6964000000006044820152606490fd5b60405162461bcd60e51b815260206004820152601260248201527141726561206f7574206f6620626f756e647360701b6044820152606490fd5b50620186a081111561042a565b60405162461bcd60e51b815260206004820152600e60248201526d149959da5bdb881a5b9d985b1a5960921b6044820152606490fd5b34610240575f366003190112610240576003545f19810190811161079757600554600654600754600854604080519586526020860194909452928401919091526060830152608082015260a090f35b34610240575f366003190112610240576001546040516001600160a01b039091168152602090f35b34610240576020366003190112610240576004355f52601560205261014060405f2080549060018101549060018060a01b036002820154166003820154600483015460058401549060068501549260078601549460ff600960088901549801541697604051998a5260208a015260408901526060880152608087015260a086015260c085015260e0840152610100830152610b5281612b26565b610120820152f35b34610240576020366003190112610240576004356001601a54610b8060ff821615612d5f565b60ff191617601a55610b918161322f565b80610ba3575b601a805460ff19169055005b5f828152601560209081526040918290206004015482519384529083015242908201527fe3972ae250606e82c6683843383cb8a51755588d2f443af42e8cb5b1e085392d90606090a28080610b97565b34610240575f366003190112610240576020600554604051908152f35b34610240576020366003190112610240576004355f52601460205260405f208054600182015491600281015460038201546004830154600584015460068501546007860154600887015491600988015493600a89015495600b8a015497600c8b015460ff1699600d8c01549b600e01549c6040519e8f918252600160a01b60019003811660208301528060a01c60ff16610ca990612b26565b60a01c60ff1660408201526060015260808d015260a08c015260c08b015260e08a01526101008901526101208801526101408701526101608601526101808501526101a08401610cf891612b30565b6101c08301526101e082015261020090f35b34610240575f36600319011261024057600954600a54600b54600c54600d54600e54604080519687526020870195909552938501929092526060840152608083015260a082015260c090f35b34610240576020366003190112610240576004356001601a54610d7c60ff821615612d5f565b60ff191617601a55610d9660ff60025460a01c1615612c81565b610d9f816131d5565b90610db760018060a01b036001840154163314612f64565b600c820160ff81541660078110156102d9576001610dd59114612e8c565b610de061046e61317f565b335f52601860205260405f205480158015611018575b610e009150613016565b610e0982612ed8565b92335f5260196020528360405f205410610fd357335f52601960205260405f20610e34858254612d9c565b9055600454916001830190818411610797577f3fac638de99d52a2e8da1c51e3cb95a979ddb3056852179130f92b5f50f1ed2c92610fc49260045560088101918560098454600e54610e84612dca565b9184835260208301918c83528d6040850192338452606086018181526080870191825260a0870192835260c0870193845260e087019442865261010088019642885261012089019a5f8c525f52601560205260405f209851895551600189015560018060a01b03905116600288019060018060a01b03166bffffffffffffffffffffffff60a01b825416179055516003870155516004860155516005850155516006840155516007830155516008820155019051610f4181612b26565b610f4a81612b26565b60ff80198354169116179055865f5260176020528560405f2055335f5260186020528560405f2055610f7e88600854612d52565b600855610f8e8354600754612d52565b600755600460ff19825416179055600e429101555460405191829133974291846040919493926060820195825260208201520152565b0390a4601a805460ff19169055005b60405162461bcd60e51b815260206004820152601760248201527f496e73756666696369656e7420636f6c6c61746572616c0000000000000000006044820152606490fd5b505f526015602052610e0060ff600960405f2001541661103781612b26565b1515610df6565b346102405760603660031901126102405761106761105a612b3d565b6044359060243590613057565b6040518091602082016020835281518091526020604084019201905f5b818110611092575050500390f35b8251845285945060209384019390920191600101611084565b34610240575f366003190112610240576020600f54604051908152f35b34610240575f366003190112610240576020601254604051908152f35b34610240575f366003190112610240576020600854604051908152f35b34610240575f366003190112610240576020601054604051908152f35b34610240575f366003190112610240575f546040516001600160a01b039091168152602090f35b34610240575f366003190112610240576020601354604051908152f35b34610240575f366003190112610240576020601154604051908152f35b34610240575f366003190112610240576020600454604051908152f35b34610240575f366003190112610240576020600654604051908152f35b34610240576040366003190112610240576111d3612b3d565b6001600160a01b03165f908152601660205260409020805460243591908210156102405760209161120391612b53565b90549060031b1c604051908152f35b34610240575f366003190112610240576002546040516001600160a01b039091168152602090f35b346102405760c036600319011261024057600435602435604435606435916084359260a43561127360018060a01b035f54163314612c2b565b85151580611541575b1561150457821515806114f8575b156114bb57831515806114b0575b1561146b576103e88210158061145f575b1561141a578185118061140e575b156113bd576107d08111611378576040519460c086019286841067ffffffffffffffff851117610783578260a07f43e786afe7a9e9a976cc21ca178c4b26e0a491d0585ee6d1edeede0778a73be498611373966040528a815287602082015288604082015283606082015284608082015201528760095584600a5585600b5580600c5581600d5582600e556040519586953399879260a094919796959260c0850198855260208501526040840152606083015260808201520152565b0390a2005b60405162461bcd60e51b815260206004820152601960248201527f416e6e75616c2072617465206f7574206f6620626f756e6473000000000000006044820152606490fd5b60405162461bcd60e51b815260206004820152602360248201527f4c69717569646174696f6e207468726573686f6c64206f7574206f6620626f756044820152626e647360e81b6064820152608490fd5b50614e208511156112b7565b60405162461bcd60e51b815260206004820152601e60248201527f436f6c6c61746572616c20726174696f206f7574206f6620626f756e647300006044820152606490fd5b506127108211156112a9565b60405162461bcd60e51b815260206004820152601760248201527f4d61782074656e6f72206f7574206f6620626f756e64730000000000000000006044820152606490fd5b50601e841115611298565b60405162461bcd60e51b81526020600482015260156024820152744d617820445352206f7574206f6620626f756e647360581b6044820152606490fd5b5061271083111561128a565b60405162461bcd60e51b81526020600482015260156024820152744d6178204c5456206f7574206f6620626f756e647360581b6044820152606490fd5b5061271086111561127c565b34610240575f366003190112610240576001546001600160a01b03811633036115ba575f80546001600160a01b031980821633908117845593166001556001600160a01b0316907f8be0079c531659141344cd1fd0a4f28419497f9722a3daafe3b4186f6b6457e09080a3005b60405162461bcd60e51b81526020600482015260116024820152702737ba103832b73234b7339037bbb732b960791b6044820152606490fd5b3461024057608036600319011261024057600435602435906044356064359060018060a01b0360025416331480156117f9575b156117a95766038d7ea4c6800083101580611795575b156117505783151580611747575b8061173e575b80611730575b80611722575b80611714575b156116cf57611373837fb6caf637b1f7ec4e42c1ba0629a75162e95137ac764076300e07a21d539320e194600f558560115582601255836013554260105560405193849333974293869192608093969594919660a084019784526020840152604083015260608201520152565b60405162461bcd60e51b815260206004820152601a60248201527f526567696f6e207072696365206f7574206f6620626f756e64730000000000006044820152606490fd5b50633b9aca00821115611662565b50633b9aca0081111561165c565b50633b9aca00841115611656565b50811515611650565b5080151561164a565b60405162461bcd60e51b815260206004820152601a60248201527f484b442f4554482072617465206f7574206f6620626f756e64730000000000006044820152606490fd5b5069d3c21bcecceda100000083111561163c565b60405162461bcd60e51b815260206004820152602260248201527f4f6e6c79206f7261636c652063616e2063616c6c20746869732066756e63746960448201526137b760f11b6064820152608490fd5b505f546001600160a01b03163314611626565b5f36600319011261024057341561187557335f5260196020526118333460405f2054612d52565b335f5260196020528060405f20556040519034825260208201527ff4d587c98d234ca4d147061e6b5167e7f41ee17f11562a9f0b49570abece859e60403392a2005b60405162461bcd60e51b815260206004820152601d60248201527f436f6c6c61746572616c20616d6f756e74206d757374206265203e20300000006044820152606490fd5b34610240576020366003190112610240576001600160a01b036118db612b3d565b165f526019602052602060405f2054604051908152f35b34610240575f366003190112610240576020600354604051908152f35b34610240576020366003190112610240576004356001601a5461193560ff821615612d5f565b60ff191617601a558015611a9d57335f5260196020528060405f205410611a4e57335f52601860205260405f205480158015611a28575b6119769150613016565b335f52601960205261198c8160405f2054612d9c565b335f5260196020528060405f20555f80808085335af16119aa612e11565b50156119ed5760405191825260208201527fdaed309a628faec6cab72194019e2a1a34e890ca9bf9be99788992dd5469281960403392a2601a805460ff19169055005b60405162461bcd60e51b8152602060048201526013602482015272115512081d1c985b9cd9995c8819985a5b1959606a1b6044820152606490fd5b505f52601560205261197660ff600960405f20015416611a4781612b26565b151561196c565b60405162461bcd60e51b815260206004820152602160248201527f496e73756666696369656e7420617661696c61626c6520636f6c6c61746572616044820152601b60fa1b6064820152608490fd5b60405162461bcd60e51b815260206004820152601d60248201527f5769746864726177616c20616d6f756e74206d757374206265203e20300000006044820152606490fd5b34610240575f36600319011261024057602060ff60025460a01c166040519015158152f35b34610240576020366003190112610240576004355f610120611b27612dca565b8281528260208201528260408201528260608201528260808201528260a08201528260c08201528260e0820152826101008201520152805f526015602052611b7460405f20541515612fd4565b5f52601560205261014060405f20611b8a612dca565b90805482526001810154906020830191825260018060a01b036002820154166040840190815260038201546060850190815260048301546080860190815260058401549060a0870191825260068501549260c0880193845260078601549460e0890195865260ff60096008890154986101008c01998a52015416976101208a0198611c1481612b26565b8952604080519a518b52905160208b015290516001600160a01b0316908901525160608801525160808701525160a08601525160c08501525160e08401525161010083015251610b5281612b26565b3461024057602036600319011261024057611c7c612b3d565b611c9060018060a01b035f54163314612c2b565b6001600160a01b03168015611ce357600280546001600160a01b0319811683179091556001600160a01b0316337f4dd5a61eefd2f66e23f9543617439b036d3876cff61ba5f68b32091986d5bf255f80a4005b60405162461bcd60e51b815260206004820152601660248201527513dc9858db19481859191c995cdcc81a5b9d985b1a5960521b6044820152606490fd5b34610240576020366003190112610240576004355f526017602052602060405f2054604051908152f35b346102405760403660031901126102405760043560243581151580612112575b156120dd57611d7a8282612d9c565b60018101809111610797576032106120a7576003548110156120625781611da091612d9c565b6001810180911161079757611dbc611db782612fa8565b612deb565b81815291601f19611dcc83612fa8565b015f5b818110611fe75750505f5b828110611ee857836040518091602082016020835281518091526020604084019201905f5b818110611e0d575050500390f35b9193509160206102006001926101e0875180518352858060a01b038582015116858401526040810151611e3f81612b26565b6040840152606081015160608401526080810151608084015260a081015160a084015260c081015160c084015260e081015160e0840152610100810151610100840152610120810151610120840152610140810151610140840152610160810151610160840152610180810151610180840152611ec66101a08201516101a0850190612b30565b6101c08101516101c084015201516101e0820152019401910191849392611dff565b611ef28183612d52565b5f52601460205260405f2090611f06612da9565b8254815260018301546001600160a01b038116602083015260a01c60ff16611f2d81612b26565b60408201526002830154606082015260038301546080820152600483015460a0820152600583015460c0820152600683015460e0820152600783015461010082015260088301546101208201526009830154610140820152600a830154610160820152600b83015461018082015260ff600c8401541660078110156102d957600193600e916101a0840152600d8101546101c084015201546101e0820152611fd58287612fc0565b52611fe08186612fc0565b5001611dda565b602090611ff2612da9565b5f81525f838201525f60408201525f60608201525f60808201525f60a08201525f60c08201525f60e08201525f6101008201525f6101208201525f6101408201525f6101608201525f6101808201525f6101a08201525f6101c08201525f6101e082015282828801015201611dcf565b60405162461bcd60e51b815260206004820152601d60248201527f52616e6765206265796f6e64206c617374206170706c69636174696f6e0000006044820152606490fd5b60405162461bcd60e51b815260206004820152600e60248201526d5061676520746f6f206c6172676560901b6044820152606490fd5b60405162461bcd60e51b815260206004820152600d60248201526c496e76616c69642072616e676560981b6044820152606490fd5b5080821115611d6b565b6020366003190112610240576004356001601a5461213d60ff821615612d5f565b60ff191617601a5561215760ff60025460a01c1615612c81565b341561241e5761216681613165565b90600982019161218360ff84541661217d81612b26565b15612b7c565b61218e61046e61317f565b6121978261322f565b50600481019283546005830193845490600f546ec097ce7bc90715b34b9f10000000006121c48285612bfa565b046127108102908082046127101490151715610797576121e6600d5486612bfa565b11156123e757670de0b6b3a7640000840290848204670de0b6b3a76400001485151715610797576ec097ce7bc90715b34b9f1000000000850291808304670de0b6b3a764000014901517156107975761223e91612c0d565b928334106123a25760025f97968897968880988161225d819a34612d9c565b9d55558260ff1982541617905560018101805487526014602052600c6040882001600660ff19825416179055548652601460205242600e6040882001550160018060a01b03815416855260186020528460408120556122be82600754612d9c565b6007556122cd84600854612d9c565b60085554604080519283526020830185905282018990524260608301526001600160a01b03169133917f200368bd4f8c2d5f0478e3b92c657aa6faf6ae23bff06b41773344e8d24b5da690608090a4335af1612327612e11565b501561235d578061233e57601a805460ff19169055005b5f80808061235794335af1612351612e11565b50612e4c565b80610b97565b60405162461bcd60e51b815260206004820152601a60248201527f436f6c6c61746572616c207472616e73666572206661696c65640000000000006044820152606490fd5b60405162461bcd60e51b815260206004820152601c60248201527f496e73756666696369656e74206c69717569646174696f6e20455448000000006044820152606490fd5b60405162461bcd60e51b815260206004820152600f60248201526e4c6f616e206973206865616c74687960881b6044820152606490fd5b60405162461bcd60e51b815260206004820152601f60248201527f4c69717569646174696f6e207061796d656e74206d757374206265203e2030006044820152606490fd5b3461024057602036600319011261024057600435612480816131d5565b61249760018060a01b036001830154163314612f64565b600c810160ff81541660078110156102d9576124ed57600360ff19825416179055600e42910155604051904282527fbe7fefdf73993fa34cad75cbe20d64f9606944da3ead284bbadf44fbb64bfa9a60203393a3005b60405162461bcd60e51b815260206004820152602960248201527f4f6e6c792070656e64696e67206170706c69636174696f6e2063616e2062652060448201526818d85b98d95b1b195960ba1b6064820152608490fd5b34610240576020366003190112610240576020612562600435612ed8565b604051908152f35b6020366003190112610240576004356001601a5461258b60ff821615612d5f565b60ff191617601a553415612876576125a281613165565b9060098201906125b960ff83541661217d81612b26565b60028301546001600160a01b0316330361283d576125da600f541515612bba565b6125e38161322f565b5060048301928354926ec097ce7bc90715b34b9f1000000000612608600f5434612bfa565b04808015612802575f9182918781106127c15750505050670de0b6b3a7640000840290848204670de0b6b3a76400001485151715610797576ec097ce7bc90715b34b9f1000000000850291808304670de0b6b3a7640000149015171561079757600192847fbcfa8ab65717f2bf654bd4caef979a72209e0811ef6c59600e0fbe88fda7c0d36127586126a86126a260ff97600f5490612c0d565b34612d9c565b998760058601955f87549c97818555558189198954161788550180545f526014602052600c60405f200160058919825416179055545f52601460205242600e60405f200155335f5260186020525f6040812055335f52601960205260405f206127128b8254612d52565b90556127208a600854612d9c565b6008555b61273085600754612d9c565b6007555460408051348152602081019690965285015242606085015233939081906080820190565b0390a3541661276681612b26565b1461277f575b50508061233e57601a805460ff19169055005b6040805192835260208301849052429083015233917f40a6c073b30d348d5502f279eef15032966da7a507818333eb283a2a1d9bee1a90606090a3818061276c565b6001955061275860ff9594996127fb7fbcfa8ab65717f2bf654bd4caef979a72209e0811ef6c59600e0fbe88fda7c0d3938a95969b612d9c565b8155612724565b60405162461bcd60e51b815260206004820152601360248201527214995c185e5b595b9d081d1bdbc81cdb585b1b606a1b6044820152606490fd5b60405162461bcd60e51b81526020600482015260116024820152702737ba103637b0b7103137b93937bbb2b960791b6044820152606490fd5b60405162461bcd60e51b815260206004820152601c60248201527f52657061796d656e7420616d6f756e74206d757374206265203e2030000000006044820152606490fd5b34610240576020366003190112610240576004356128e360018060a01b035f54163314612c2b565b6128f560ff60025460a01c1615612c81565b6128fe816131d5565b600c810160ff81541660078110156102d95761291a9015612cc2565b61292561046e61317f565b600160ff1982541617905560078101549161294f600883019380855542600e850155600654612d52565b600655600182015492546009830154600a840154600b909401546040805193845260208401929092529082019390935260608101929092524260808301526001600160a01b039092169133917f4f51ea2de24c6a7df68110092660d86556b1f997f71beb79c768eb9fb7997d6d9060a090a4005b34610240575f3660031901126102405760206129dd61317f565b6040519015158152f35b346102405760203660031901126102405760043580151580820361024057612a1960018060a01b035f54163314612c2b565b6002805460ff60a01b191660a09290921b60ff60a01b1691909117905515612a6257337f62e78cea01bee320cd4e420270b5ea74000d11b0c9f74754ebdbfc544b05a2585f80a2005b337f5db9ee0a495bf2e6ff9c91a7834c1ba4fdd244a5e8aa4e537bd38aeae4b073aa5f80a2005b3461024057602036600319011261024057612aa5600435613165565b60ff600982015416612ab681612b26565b1580612b19575b612ac690612b7c565b6ec097ce7bc90715b34b9f1000000000612af1600f54612ae7811515612bba565b6005840154612bfa565b0490612710820291808304612710149015171561079757602091600461256292015490612c0d565b5060048101541515612abd565b600311156102d957565b9060078210156102d95752565b600435906001600160a01b038216820361024057565b8054821015612b68575f5260205f2001905f90565b634e487b7160e01b5f52603260045260245ffd5b15612b8357565b60405162461bcd60e51b815260206004820152600f60248201526e4c6f616e206e6f742061637469766560881b6044820152606490fd5b15612bc157565b60405162461bcd60e51b815260206004820152601160248201527013dc9858db19481c985d19481d5b9cd95d607a1b6044820152606490fd5b8181029291811591840414171561079757565b8115612c17570490565b634e487b7160e01b5f52601260045260245ffd5b15612c3257565b60405162461bcd60e51b815260206004820152602160248201527f4f6e6c79206f776e65722063616e2063616c6c20746869732066756e6374696f6044820152603760f91b6064820152608490fd5b15612c8857565b60405162461bcd60e51b815260206004820152601260248201527110dbdb9d1c9858dd081a5cc81c185d5cd95960721b6044820152606490fd5b15612cc957565b60405162461bcd60e51b815260206004820152601760248201527f4170706c69636174696f6e206e6f742070656e64696e670000000000000000006044820152606490fd5b15612d1557565b60405162461bcd60e51b81526020600482015260156024820152744f7261636c65207072696365206973207374616c6560581b6044820152606490fd5b9190820180921161079757565b15612d6657565b60405162461bcd60e51b815260206004820152600e60248201526d1499595b9d1c985b9d0818d85b1b60921b6044820152606490fd5b9190820391821161079757565b60405190610200820182811067ffffffffffffffff82111761078357604052565b60405190610140820182811067ffffffffffffffff82111761078357604052565b6040519190601f01601f1916820167ffffffffffffffff81118382101761078357604052565b3d15612e47573d9067ffffffffffffffff821161078357612e3b601f8301601f1916602001612deb565b9182523d5f602084013e565b606090565b15612e5357565b60405162461bcd60e51b8152602060048201526011602482015270115512081c99599d5b990819985a5b1959607a1b6044820152606490fd5b15612e9357565b60405162461bcd60e51b815260206004820152601860248201527f4170706c69636174696f6e206e6f7420617070726f76656400000000000000006044820152606490fd5b612ee36008916131d5565b0154612ef0811515612e8c565b612710612f0e600f5492612f05841515612bba565b600c5490612bfa565b0490670de0b6b3a7640000820291808304670de0b6b3a76400001481151715610797576ec097ce7bc90715b34b9f10000000000291808304670de0b6b3a7640000149015171561079757612f6191612c0d565b90565b15612f6b57565b60405162461bcd60e51b81526020600482015260156024820152742737ba1030b8383634b1b0ba34b7b71037bbb732b960591b6044820152606490fd5b67ffffffffffffffff81116107835760051b60200190565b8051821015612b685760209160051b010190565b15612fdb57565b60405162461bcd60e51b8152602060048201526013602482015272131bd85b88191bd95cc81b9bdd08195e1a5cdd606a1b6044820152606490fd5b1561301d57565b60405162461bcd60e51b8152602060048201526012602482015271416374697665206c6f616e2065786973747360701b6044820152606490fd5b929190928115158061315a575b156131215760018060a01b03165f52601660205260405f2090815480851015613108578461309191612d9c565b90808210156131005750905b6130a9611db783612fa8565b82815290601f196130b984612fa8565b0136602084013781945f5b8481106130d2575050505050565b806130e86130e260019385612d52565b85612b53565b90549060031b1c6130f98287612fc0565b52016130c4565b90509061309d565b50505090506131176020612deb565b5f81525f36813790565b60405162461bcd60e51b8152602060048201526011602482015270496e76616c696420706167652073697a6560781b6044820152606490fd5b506032821115613064565b5f52601560205260405f209061317d82541515612fd4565b565b600f541515806131ca575b806131bf575b806131b4575b8061319e5790565b5062278d006131af60105442612d9c565b111590565b506013541515613196565b506012541515613190565b50601154151561318a565b5f52601460205260405f20908154156131ea57565b60405162461bcd60e51b815260206004820152601a60248201527f4170706c69636174696f6e20646f6573206e6f742065786973740000000000006044820152606490fd5b61323890613165565b9060ff60098301541661324a81612b26565b158015906132c4575b6132bf576008820191613267835442612d9c565b80156132b85764496cebb80061328b60048401926104896006855496015486612bfa565b049081944290558161329c57505050565b6132a9826132b394612d52565b9055600754612d52565b600755565b505f925050565b5f9150565b50600482015415613253565b600954605a8102811590828104605a1482171561079757606490048310801590613353575b61334a5760468202918204604614171561079757606490041190811591613326575b5061332157600190565b600290565b9050600a54604681029080820460461490151715610797576064900411155f613317565b50505050600390565b50600a54605a810290808204605a149015171561079757606490048410156132f556fea2646970667358221220804f5197e841f3b330cde71f1fb628c561fe30535f61b46acc8441b85c2baccf64736f6c634300081a0033'
export const SPATIAL_MORTGAGE_DEPLOYED_BYTECODE = '0x60806040526004361015610011575f80fd5b5f3560e01c806312a9843a14612a8957806316c38b3c146129e75780631afaad01146129c3578063213fbf1b146128bb5780632247463e1461256a5780633985b10e146125445780633d33158614612463578063415f12401461211c57806341702a1614611d4b57806347d27d2d14611d215780634c69c00f14611c63578063504006ca14611b075780635c975abb14611ae25780636112fe2e1461190f578063625338cb146118f25780636490b00a146118ba5780636f7581401461180c578063701c08f4146115f357806379ba50971461154d5780637adf764d1461123a5780637dc0d1d0146112125780637f03970d146111ba578063844c71e71461119d57806387c514591461118057806389ded851146111635780638b1be013146111465780638da5cb5b1461111f578063aa22fa4214611102578063ac36f8b1146110e5578063b3bfb3ed146110c8578063b635a771146110ab578063baa9dd0d1461103e578063c5ebeaec14610d56578063cff0ab9614610d0a578063dfefadff14610c10578063e007cc9c14610bf3578063e0dc175014610b5a578063e1ec3c6814610ab8578063e30c397814610a90578063e845521514610a41578063edddb9a0146103cd578063f2fde38b1461030a578063f6ccc9a0146102ed578063fb3079da146102445763fd02b7a514610208575f80fd5b34610240576020366003190112610240576001600160a01b03610229612b3d565b165f526018602052602060405f2054604051908152f35b5f80fd5b346102405760403660031901126102405760043561026c60018060a01b035f54163314612c2b565b610275816131d5565b600c810160ff81541660078110156102d9576102919015612cc2565b600260ff19825416179055600e429101556040519060243582524260208301527ff459c930e10d85a173c3888eded26e9bd3ecfdb36d2c999822ff1f0cdbd6d12d60403393a3005b634e487b7160e01b5f52602160045260245ffd5b34610240575f366003190112610240576020600754604051908152f35b3461024057602036600319011261024057610323612b3d565b5f546001600160a01b03169061033a338314612c2b565b6001600160a01b031690811515806103c3575b1561038a57600180546001600160a01b031916831790557f38d16b8cac22d99fc7c124b9cd0de2d3fa1faef420bfe791d8c362d765e227005f80a3005b60405162461bcd60e51b815260206004820152601160248201527013995dc81bdddb995c881a5b9d985b1a59607a1b6044820152606490fd5b508082141561034d565b346102405760c036600319011261024057600435600381101561024057602435906044359060643560843560a4359461040e60ff60025460a01c1615612c81565b61041784612b26565b60028411610a0b576064811015806109fe575b156109c4576064851161097f5782151580610971575b1561092c57811590811580610920575b156108e557861515806108d6575b156108915761047361046e61317f565b612d0e565b61047c85612b26565b846108685761048e816011545b612bfa565b908115610823578660640360648111610797576104ad6064918a612bfa565b0492600c850290858204600c141715610797576104cd6104e49185612c0d565b6201d4c06104dd600e5487612bfa565b0490612d52565b926127108102908082046127101490151715610797578261050491612c0d565b926127108102908082046127101490151715610797578561052491612c0d565b9360095484116107e757600a5485116107ab5761054185856132d0565b956003549860018a01808b116107975760035561055c612da9565b928a8452602084019433865260408501956105768c612b26565b8b875260608601918252608086019288845260a0870194855260c0870195865260e08701528d6101008701525f61012087015288610140870152896101608701528a6101808701525f6101a0870152426101c0870152426101e08701528c5f52601460205260405f209686518855600188019160018060a01b039060018060a01b03905116166bffffffffffffffffffffffff60a01b8354161782555161061c81612b26565b61062581612b26565b815460ff60a01b191660a09190911b60ff60a01b1617905551600286015551600385015551600484015551600583015560e0810151600683015561010081015160078084019190915561012082015160088401556101408201516009840155610160820151600a840155610180820151600b8401556101a0820151600c84019290918210156102d957600e926101e09260ff801983541691161790556101c0810151600d8501550151910155335f52601660205260405f209687549768010000000000000000891015610783578861070491600160209b018155612b53565b81549060031b9089821b915f19901b191617905561072481600554612d52565b6005556040519561073481612b26565b86528786015260408501526060840152608083015260a08201524260c0820152817f6e565a6a4ae1259b979562f7775ae88006614762de3e54e926f4d0d6dec1e54460e03393a3604051908152f35b634e487b7160e01b5f52604160045260245ffd5b634e487b7160e01b5f52601160045260245ffd5b60405162461bcd60e51b8152602060048201526014602482015273044535220657863656564732064656d6f206361760641b6044820152606490fd5b60405162461bcd60e51b815260206004820152601460248201527304c545620657863656564732064656d6f206361760641b6044820152606490fd5b60405162461bcd60e51b815260206004820152601a60248201527f50726f70657274792076616c7565206d757374206265203e20300000000000006044820152606490fd5b61087185612b26565b600185036108855761048e81601254612bfa565b61048e81601354612bfa565b60405162461bcd60e51b815260206004820152601c60248201527f526571756573746564206c6f616e206f7574206f6620626f756e6473000000006044820152606490fd5b5064e8d4a5100087111561045e565b60405162461bcd60e51b815260206004820152601360248201527254656e6f72206f7574206f6620626f756e647360681b6044820152606490fd5b50600b54831115610450565b60405162461bcd60e51b815260206004820152601c60248201527f4d6f6e74686c7920696e636f6d65206f7574206f6620626f756e6473000000006044820152606490fd5b506305f5e100831115610440565b60405162461bcd60e51b815260206004820152601c60248201527f446f776e207061796d656e742070657263656e7420696e76616c6964000000006044820152606490fd5b60405162461bcd60e51b815260206004820152601260248201527141726561206f7574206f6620626f756e647360701b6044820152606490fd5b50620186a081111561042a565b60405162461bcd60e51b815260206004820152600e60248201526d149959da5bdb881a5b9d985b1a5960921b6044820152606490fd5b34610240575f366003190112610240576003545f19810190811161079757600554600654600754600854604080519586526020860194909452928401919091526060830152608082015260a090f35b34610240575f366003190112610240576001546040516001600160a01b039091168152602090f35b34610240576020366003190112610240576004355f52601560205261014060405f2080549060018101549060018060a01b036002820154166003820154600483015460058401549060068501549260078601549460ff600960088901549801541697604051998a5260208a015260408901526060880152608087015260a086015260c085015260e0840152610100830152610b5281612b26565b610120820152f35b34610240576020366003190112610240576004356001601a54610b8060ff821615612d5f565b60ff191617601a55610b918161322f565b80610ba3575b601a805460ff19169055005b5f828152601560209081526040918290206004015482519384529083015242908201527fe3972ae250606e82c6683843383cb8a51755588d2f443af42e8cb5b1e085392d90606090a28080610b97565b34610240575f366003190112610240576020600554604051908152f35b34610240576020366003190112610240576004355f52601460205260405f208054600182015491600281015460038201546004830154600584015460068501546007860154600887015491600988015493600a89015495600b8a015497600c8b015460ff1699600d8c01549b600e01549c6040519e8f918252600160a01b60019003811660208301528060a01c60ff16610ca990612b26565b60a01c60ff1660408201526060015260808d015260a08c015260c08b015260e08a01526101008901526101208801526101408701526101608601526101808501526101a08401610cf891612b30565b6101c08301526101e082015261020090f35b34610240575f36600319011261024057600954600a54600b54600c54600d54600e54604080519687526020870195909552938501929092526060840152608083015260a082015260c090f35b34610240576020366003190112610240576004356001601a54610d7c60ff821615612d5f565b60ff191617601a55610d9660ff60025460a01c1615612c81565b610d9f816131d5565b90610db760018060a01b036001840154163314612f64565b600c820160ff81541660078110156102d9576001610dd59114612e8c565b610de061046e61317f565b335f52601860205260405f205480158015611018575b610e009150613016565b610e0982612ed8565b92335f5260196020528360405f205410610fd357335f52601960205260405f20610e34858254612d9c565b9055600454916001830190818411610797577f3fac638de99d52a2e8da1c51e3cb95a979ddb3056852179130f92b5f50f1ed2c92610fc49260045560088101918560098454600e54610e84612dca565b9184835260208301918c83528d6040850192338452606086018181526080870191825260a0870192835260c0870193845260e087019442865261010088019642885261012089019a5f8c525f52601560205260405f209851895551600189015560018060a01b03905116600288019060018060a01b03166bffffffffffffffffffffffff60a01b825416179055516003870155516004860155516005850155516006840155516007830155516008820155019051610f4181612b26565b610f4a81612b26565b60ff80198354169116179055865f5260176020528560405f2055335f5260186020528560405f2055610f7e88600854612d52565b600855610f8e8354600754612d52565b600755600460ff19825416179055600e429101555460405191829133974291846040919493926060820195825260208201520152565b0390a4601a805460ff19169055005b60405162461bcd60e51b815260206004820152601760248201527f496e73756666696369656e7420636f6c6c61746572616c0000000000000000006044820152606490fd5b505f526015602052610e0060ff600960405f2001541661103781612b26565b1515610df6565b346102405760603660031901126102405761106761105a612b3d565b6044359060243590613057565b6040518091602082016020835281518091526020604084019201905f5b818110611092575050500390f35b8251845285945060209384019390920191600101611084565b34610240575f366003190112610240576020600f54604051908152f35b34610240575f366003190112610240576020601254604051908152f35b34610240575f366003190112610240576020600854604051908152f35b34610240575f366003190112610240576020601054604051908152f35b34610240575f366003190112610240575f546040516001600160a01b039091168152602090f35b34610240575f366003190112610240576020601354604051908152f35b34610240575f366003190112610240576020601154604051908152f35b34610240575f366003190112610240576020600454604051908152f35b34610240575f366003190112610240576020600654604051908152f35b34610240576040366003190112610240576111d3612b3d565b6001600160a01b03165f908152601660205260409020805460243591908210156102405760209161120391612b53565b90549060031b1c604051908152f35b34610240575f366003190112610240576002546040516001600160a01b039091168152602090f35b346102405760c036600319011261024057600435602435604435606435916084359260a43561127360018060a01b035f54163314612c2b565b85151580611541575b1561150457821515806114f8575b156114bb57831515806114b0575b1561146b576103e88210158061145f575b1561141a578185118061140e575b156113bd576107d08111611378576040519460c086019286841067ffffffffffffffff851117610783578260a07f43e786afe7a9e9a976cc21ca178c4b26e0a491d0585ee6d1edeede0778a73be498611373966040528a815287602082015288604082015283606082015284608082015201528760095584600a5585600b5580600c5581600d5582600e556040519586953399879260a094919796959260c0850198855260208501526040840152606083015260808201520152565b0390a2005b60405162461bcd60e51b815260206004820152601960248201527f416e6e75616c2072617465206f7574206f6620626f756e6473000000000000006044820152606490fd5b60405162461bcd60e51b815260206004820152602360248201527f4c69717569646174696f6e207468726573686f6c64206f7574206f6620626f756044820152626e647360e81b6064820152608490fd5b50614e208511156112b7565b60405162461bcd60e51b815260206004820152601e60248201527f436f6c6c61746572616c20726174696f206f7574206f6620626f756e647300006044820152606490fd5b506127108211156112a9565b60405162461bcd60e51b815260206004820152601760248201527f4d61782074656e6f72206f7574206f6620626f756e64730000000000000000006044820152606490fd5b50601e841115611298565b60405162461bcd60e51b81526020600482015260156024820152744d617820445352206f7574206f6620626f756e647360581b6044820152606490fd5b5061271083111561128a565b60405162461bcd60e51b81526020600482015260156024820152744d6178204c5456206f7574206f6620626f756e647360581b6044820152606490fd5b5061271086111561127c565b34610240575f366003190112610240576001546001600160a01b03811633036115ba575f80546001600160a01b031980821633908117845593166001556001600160a01b0316907f8be0079c531659141344cd1fd0a4f28419497f9722a3daafe3b4186f6b6457e09080a3005b60405162461bcd60e51b81526020600482015260116024820152702737ba103832b73234b7339037bbb732b960791b6044820152606490fd5b3461024057608036600319011261024057600435602435906044356064359060018060a01b0360025416331480156117f9575b156117a95766038d7ea4c6800083101580611795575b156117505783151580611747575b8061173e575b80611730575b80611722575b80611714575b156116cf57611373837fb6caf637b1f7ec4e42c1ba0629a75162e95137ac764076300e07a21d539320e194600f558560115582601255836013554260105560405193849333974293869192608093969594919660a084019784526020840152604083015260608201520152565b60405162461bcd60e51b815260206004820152601a60248201527f526567696f6e207072696365206f7574206f6620626f756e64730000000000006044820152606490fd5b50633b9aca00821115611662565b50633b9aca0081111561165c565b50633b9aca00841115611656565b50811515611650565b5080151561164a565b60405162461bcd60e51b815260206004820152601a60248201527f484b442f4554482072617465206f7574206f6620626f756e64730000000000006044820152606490fd5b5069d3c21bcecceda100000083111561163c565b60405162461bcd60e51b815260206004820152602260248201527f4f6e6c79206f7261636c652063616e2063616c6c20746869732066756e63746960448201526137b760f11b6064820152608490fd5b505f546001600160a01b03163314611626565b5f36600319011261024057341561187557335f5260196020526118333460405f2054612d52565b335f5260196020528060405f20556040519034825260208201527ff4d587c98d234ca4d147061e6b5167e7f41ee17f11562a9f0b49570abece859e60403392a2005b60405162461bcd60e51b815260206004820152601d60248201527f436f6c6c61746572616c20616d6f756e74206d757374206265203e20300000006044820152606490fd5b34610240576020366003190112610240576001600160a01b036118db612b3d565b165f526019602052602060405f2054604051908152f35b34610240575f366003190112610240576020600354604051908152f35b34610240576020366003190112610240576004356001601a5461193560ff821615612d5f565b60ff191617601a558015611a9d57335f5260196020528060405f205410611a4e57335f52601860205260405f205480158015611a28575b6119769150613016565b335f52601960205261198c8160405f2054612d9c565b335f5260196020528060405f20555f80808085335af16119aa612e11565b50156119ed5760405191825260208201527fdaed309a628faec6cab72194019e2a1a34e890ca9bf9be99788992dd5469281960403392a2601a805460ff19169055005b60405162461bcd60e51b8152602060048201526013602482015272115512081d1c985b9cd9995c8819985a5b1959606a1b6044820152606490fd5b505f52601560205261197660ff600960405f20015416611a4781612b26565b151561196c565b60405162461bcd60e51b815260206004820152602160248201527f496e73756666696369656e7420617661696c61626c6520636f6c6c61746572616044820152601b60fa1b6064820152608490fd5b60405162461bcd60e51b815260206004820152601d60248201527f5769746864726177616c20616d6f756e74206d757374206265203e20300000006044820152606490fd5b34610240575f36600319011261024057602060ff60025460a01c166040519015158152f35b34610240576020366003190112610240576004355f610120611b27612dca565b8281528260208201528260408201528260608201528260808201528260a08201528260c08201528260e0820152826101008201520152805f526015602052611b7460405f20541515612fd4565b5f52601560205261014060405f20611b8a612dca565b90805482526001810154906020830191825260018060a01b036002820154166040840190815260038201546060850190815260048301546080860190815260058401549060a0870191825260068501549260c0880193845260078601549460e0890195865260ff60096008890154986101008c01998a52015416976101208a0198611c1481612b26565b8952604080519a518b52905160208b015290516001600160a01b0316908901525160608801525160808701525160a08601525160c08501525160e08401525161010083015251610b5281612b26565b3461024057602036600319011261024057611c7c612b3d565b611c9060018060a01b035f54163314612c2b565b6001600160a01b03168015611ce357600280546001600160a01b0319811683179091556001600160a01b0316337f4dd5a61eefd2f66e23f9543617439b036d3876cff61ba5f68b32091986d5bf255f80a4005b60405162461bcd60e51b815260206004820152601660248201527513dc9858db19481859191c995cdcc81a5b9d985b1a5960521b6044820152606490fd5b34610240576020366003190112610240576004355f526017602052602060405f2054604051908152f35b346102405760403660031901126102405760043560243581151580612112575b156120dd57611d7a8282612d9c565b60018101809111610797576032106120a7576003548110156120625781611da091612d9c565b6001810180911161079757611dbc611db782612fa8565b612deb565b81815291601f19611dcc83612fa8565b015f5b818110611fe75750505f5b828110611ee857836040518091602082016020835281518091526020604084019201905f5b818110611e0d575050500390f35b9193509160206102006001926101e0875180518352858060a01b038582015116858401526040810151611e3f81612b26565b6040840152606081015160608401526080810151608084015260a081015160a084015260c081015160c084015260e081015160e0840152610100810151610100840152610120810151610120840152610140810151610140840152610160810151610160840152610180810151610180840152611ec66101a08201516101a0850190612b30565b6101c08101516101c084015201516101e0820152019401910191849392611dff565b611ef28183612d52565b5f52601460205260405f2090611f06612da9565b8254815260018301546001600160a01b038116602083015260a01c60ff16611f2d81612b26565b60408201526002830154606082015260038301546080820152600483015460a0820152600583015460c0820152600683015460e0820152600783015461010082015260088301546101208201526009830154610140820152600a830154610160820152600b83015461018082015260ff600c8401541660078110156102d957600193600e916101a0840152600d8101546101c084015201546101e0820152611fd58287612fc0565b52611fe08186612fc0565b5001611dda565b602090611ff2612da9565b5f81525f838201525f60408201525f60608201525f60808201525f60a08201525f60c08201525f60e08201525f6101008201525f6101208201525f6101408201525f6101608201525f6101808201525f6101a08201525f6101c08201525f6101e082015282828801015201611dcf565b60405162461bcd60e51b815260206004820152601d60248201527f52616e6765206265796f6e64206c617374206170706c69636174696f6e0000006044820152606490fd5b60405162461bcd60e51b815260206004820152600e60248201526d5061676520746f6f206c6172676560901b6044820152606490fd5b60405162461bcd60e51b815260206004820152600d60248201526c496e76616c69642072616e676560981b6044820152606490fd5b5080821115611d6b565b6020366003190112610240576004356001601a5461213d60ff821615612d5f565b60ff191617601a5561215760ff60025460a01c1615612c81565b341561241e5761216681613165565b90600982019161218360ff84541661217d81612b26565b15612b7c565b61218e61046e61317f565b6121978261322f565b50600481019283546005830193845490600f546ec097ce7bc90715b34b9f10000000006121c48285612bfa565b046127108102908082046127101490151715610797576121e6600d5486612bfa565b11156123e757670de0b6b3a7640000840290848204670de0b6b3a76400001485151715610797576ec097ce7bc90715b34b9f1000000000850291808304670de0b6b3a764000014901517156107975761223e91612c0d565b928334106123a25760025f97968897968880988161225d819a34612d9c565b9d55558260ff1982541617905560018101805487526014602052600c6040882001600660ff19825416179055548652601460205242600e6040882001550160018060a01b03815416855260186020528460408120556122be82600754612d9c565b6007556122cd84600854612d9c565b60085554604080519283526020830185905282018990524260608301526001600160a01b03169133917f200368bd4f8c2d5f0478e3b92c657aa6faf6ae23bff06b41773344e8d24b5da690608090a4335af1612327612e11565b501561235d578061233e57601a805460ff19169055005b5f80808061235794335af1612351612e11565b50612e4c565b80610b97565b60405162461bcd60e51b815260206004820152601a60248201527f436f6c6c61746572616c207472616e73666572206661696c65640000000000006044820152606490fd5b60405162461bcd60e51b815260206004820152601c60248201527f496e73756666696369656e74206c69717569646174696f6e20455448000000006044820152606490fd5b60405162461bcd60e51b815260206004820152600f60248201526e4c6f616e206973206865616c74687960881b6044820152606490fd5b60405162461bcd60e51b815260206004820152601f60248201527f4c69717569646174696f6e207061796d656e74206d757374206265203e2030006044820152606490fd5b3461024057602036600319011261024057600435612480816131d5565b61249760018060a01b036001830154163314612f64565b600c810160ff81541660078110156102d9576124ed57600360ff19825416179055600e42910155604051904282527fbe7fefdf73993fa34cad75cbe20d64f9606944da3ead284bbadf44fbb64bfa9a60203393a3005b60405162461bcd60e51b815260206004820152602960248201527f4f6e6c792070656e64696e67206170706c69636174696f6e2063616e2062652060448201526818d85b98d95b1b195960ba1b6064820152608490fd5b34610240576020366003190112610240576020612562600435612ed8565b604051908152f35b6020366003190112610240576004356001601a5461258b60ff821615612d5f565b60ff191617601a553415612876576125a281613165565b9060098201906125b960ff83541661217d81612b26565b60028301546001600160a01b0316330361283d576125da600f541515612bba565b6125e38161322f565b5060048301928354926ec097ce7bc90715b34b9f1000000000612608600f5434612bfa565b04808015612802575f9182918781106127c15750505050670de0b6b3a7640000840290848204670de0b6b3a76400001485151715610797576ec097ce7bc90715b34b9f1000000000850291808304670de0b6b3a7640000149015171561079757600192847fbcfa8ab65717f2bf654bd4caef979a72209e0811ef6c59600e0fbe88fda7c0d36127586126a86126a260ff97600f5490612c0d565b34612d9c565b998760058601955f87549c97818555558189198954161788550180545f526014602052600c60405f200160058919825416179055545f52601460205242600e60405f200155335f5260186020525f6040812055335f52601960205260405f206127128b8254612d52565b90556127208a600854612d9c565b6008555b61273085600754612d9c565b6007555460408051348152602081019690965285015242606085015233939081906080820190565b0390a3541661276681612b26565b1461277f575b50508061233e57601a805460ff19169055005b6040805192835260208301849052429083015233917f40a6c073b30d348d5502f279eef15032966da7a507818333eb283a2a1d9bee1a90606090a3818061276c565b6001955061275860ff9594996127fb7fbcfa8ab65717f2bf654bd4caef979a72209e0811ef6c59600e0fbe88fda7c0d3938a95969b612d9c565b8155612724565b60405162461bcd60e51b815260206004820152601360248201527214995c185e5b595b9d081d1bdbc81cdb585b1b606a1b6044820152606490fd5b60405162461bcd60e51b81526020600482015260116024820152702737ba103637b0b7103137b93937bbb2b960791b6044820152606490fd5b60405162461bcd60e51b815260206004820152601c60248201527f52657061796d656e7420616d6f756e74206d757374206265203e2030000000006044820152606490fd5b34610240576020366003190112610240576004356128e360018060a01b035f54163314612c2b565b6128f560ff60025460a01c1615612c81565b6128fe816131d5565b600c810160ff81541660078110156102d95761291a9015612cc2565b61292561046e61317f565b600160ff1982541617905560078101549161294f600883019380855542600e850155600654612d52565b600655600182015492546009830154600a840154600b909401546040805193845260208401929092529082019390935260608101929092524260808301526001600160a01b039092169133917f4f51ea2de24c6a7df68110092660d86556b1f997f71beb79c768eb9fb7997d6d9060a090a4005b34610240575f3660031901126102405760206129dd61317f565b6040519015158152f35b346102405760203660031901126102405760043580151580820361024057612a1960018060a01b035f54163314612c2b565b6002805460ff60a01b191660a09290921b60ff60a01b1691909117905515612a6257337f62e78cea01bee320cd4e420270b5ea74000d11b0c9f74754ebdbfc544b05a2585f80a2005b337f5db9ee0a495bf2e6ff9c91a7834c1ba4fdd244a5e8aa4e537bd38aeae4b073aa5f80a2005b3461024057602036600319011261024057612aa5600435613165565b60ff600982015416612ab681612b26565b1580612b19575b612ac690612b7c565b6ec097ce7bc90715b34b9f1000000000612af1600f54612ae7811515612bba565b6005840154612bfa565b0490612710820291808304612710149015171561079757602091600461256292015490612c0d565b5060048101541515612abd565b600311156102d957565b9060078210156102d95752565b600435906001600160a01b038216820361024057565b8054821015612b68575f5260205f2001905f90565b634e487b7160e01b5f52603260045260245ffd5b15612b8357565b60405162461bcd60e51b815260206004820152600f60248201526e4c6f616e206e6f742061637469766560881b6044820152606490fd5b15612bc157565b60405162461bcd60e51b815260206004820152601160248201527013dc9858db19481c985d19481d5b9cd95d607a1b6044820152606490fd5b8181029291811591840414171561079757565b8115612c17570490565b634e487b7160e01b5f52601260045260245ffd5b15612c3257565b60405162461bcd60e51b815260206004820152602160248201527f4f6e6c79206f776e65722063616e2063616c6c20746869732066756e6374696f6044820152603760f91b6064820152608490fd5b15612c8857565b60405162461bcd60e51b815260206004820152601260248201527110dbdb9d1c9858dd081a5cc81c185d5cd95960721b6044820152606490fd5b15612cc957565b60405162461bcd60e51b815260206004820152601760248201527f4170706c69636174696f6e206e6f742070656e64696e670000000000000000006044820152606490fd5b15612d1557565b60405162461bcd60e51b81526020600482015260156024820152744f7261636c65207072696365206973207374616c6560581b6044820152606490fd5b9190820180921161079757565b15612d6657565b60405162461bcd60e51b815260206004820152600e60248201526d1499595b9d1c985b9d0818d85b1b60921b6044820152606490fd5b9190820391821161079757565b60405190610200820182811067ffffffffffffffff82111761078357604052565b60405190610140820182811067ffffffffffffffff82111761078357604052565b6040519190601f01601f1916820167ffffffffffffffff81118382101761078357604052565b3d15612e47573d9067ffffffffffffffff821161078357612e3b601f8301601f1916602001612deb565b9182523d5f602084013e565b606090565b15612e5357565b60405162461bcd60e51b8152602060048201526011602482015270115512081c99599d5b990819985a5b1959607a1b6044820152606490fd5b15612e9357565b60405162461bcd60e51b815260206004820152601860248201527f4170706c69636174696f6e206e6f7420617070726f76656400000000000000006044820152606490fd5b612ee36008916131d5565b0154612ef0811515612e8c565b612710612f0e600f5492612f05841515612bba565b600c5490612bfa565b0490670de0b6b3a7640000820291808304670de0b6b3a76400001481151715610797576ec097ce7bc90715b34b9f10000000000291808304670de0b6b3a7640000149015171561079757612f6191612c0d565b90565b15612f6b57565b60405162461bcd60e51b81526020600482015260156024820152742737ba1030b8383634b1b0ba34b7b71037bbb732b960591b6044820152606490fd5b67ffffffffffffffff81116107835760051b60200190565b8051821015612b685760209160051b010190565b15612fdb57565b60405162461bcd60e51b8152602060048201526013602482015272131bd85b88191bd95cc81b9bdd08195e1a5cdd606a1b6044820152606490fd5b1561301d57565b60405162461bcd60e51b8152602060048201526012602482015271416374697665206c6f616e2065786973747360701b6044820152606490fd5b929190928115158061315a575b156131215760018060a01b03165f52601660205260405f2090815480851015613108578461309191612d9c565b90808210156131005750905b6130a9611db783612fa8565b82815290601f196130b984612fa8565b0136602084013781945f5b8481106130d2575050505050565b806130e86130e260019385612d52565b85612b53565b90549060031b1c6130f98287612fc0565b52016130c4565b90509061309d565b50505090506131176020612deb565b5f81525f36813790565b60405162461bcd60e51b8152602060048201526011602482015270496e76616c696420706167652073697a6560781b6044820152606490fd5b506032821115613064565b5f52601560205260405f209061317d82541515612fd4565b565b600f541515806131ca575b806131bf575b806131b4575b8061319e5790565b5062278d006131af60105442612d9c565b111590565b506013541515613196565b506012541515613190565b50601154151561318a565b5f52601460205260405f20908154156131ea57565b60405162461bcd60e51b815260206004820152601a60248201527f4170706c69636174696f6e20646f6573206e6f742065786973740000000000006044820152606490fd5b61323890613165565b9060ff60098301541661324a81612b26565b158015906132c4575b6132bf576008820191613267835442612d9c565b80156132b85764496cebb80061328b60048401926104896006855496015486612bfa565b049081944290558161329c57505050565b6132a9826132b394612d52565b9055600754612d52565b600755565b505f925050565b5f9150565b50600482015415613253565b600954605a8102811590828104605a1482171561079757606490048310801590613353575b61334a5760468202918204604614171561079757606490041190811591613326575b5061332157600190565b600290565b9050600a54604681029080820460461490151715610797576064900411155f613317565b50505050600390565b50600a54605a810290808204605a149015171561079757606490048410156132f556fea2646970667358221220804f5197e841f3b330cde71f1fb628c561fe30535f61b46acc8441b85c2baccf64736f6c634300081a0033'
export const SPATIAL_MORTGAGE_RUNTIME_CODE_HASH = '0x927e574f0844339ff1eaecd323da3fae110dafd568b05f81b56e6409ac4e8bee'

import { keccak256, type Provider } from 'ethers'

export const CONTRACT_ADDRESS_STORAGE_KEY = 'aura.spatialMortgage.address'

const ADDRESS_PATTERN = /^0x[a-fA-F0-9]{40}$/
const SEPOLIA_CHAIN_ID = 11155111n

function configuredAddress(): string | null {
  const value = import.meta.env.VITE_SPATIAL_MORTGAGE_ADDRESS
  return typeof value === 'string' && ADDRESS_PATTERN.test(value) ? value : null
}

export function readStoredContractAddress(): string | null {
  if (typeof window === 'undefined') return configuredAddress()
  try {
    const value = window.localStorage.getItem(CONTRACT_ADDRESS_STORAGE_KEY)
    return value && ADDRESS_PATTERN.test(value) ? value : configuredAddress()
  } catch {
    return configuredAddress()
  }
}

export function writeStoredContractAddress(address: string): void {
  try {
    window.localStorage.setItem(CONTRACT_ADDRESS_STORAGE_KEY, address)
  } catch {
    return
  }
}

export function clearStoredContractAddress(): void {
  try {
    window.localStorage.removeItem(CONTRACT_ADDRESS_STORAGE_KEY)
  } catch {
    return
  }
}

export async function validateDeployedContractAddress(
  provider: Provider,
  address: string
): Promise<{ ok: boolean; reason?: string }> {
  if (!ADDRESS_PATTERN.test(address)) {
    return { ok: false, reason: 'Contract address is invalid.' }
  }

  try {
    const network = await provider.getNetwork()
    if (network.chainId !== SEPOLIA_CHAIN_ID) {
      return { ok: false, reason: 'Wrong network. Switch MetaMask to Sepolia (chainId 11155111).' }
    }

    const code = await provider.getCode(address)
    if (!code || code === '0x') {
      return { ok: false, reason: 'No contract code found at the configured address on Sepolia.' }
    }

    if (keccak256(code) !== SPATIAL_MORTGAGE_RUNTIME_CODE_HASH) {
      return { ok: false, reason: 'Runtime code does not match the bundled SpatialMortgageV2 artifact.' }
    }

    return { ok: true }
  } catch (err: unknown) {
    const message =
      err && typeof err === 'object' && 'shortMessage' in err && typeof err.shortMessage === 'string'
        ? err.shortMessage
        : err instanceof Error
          ? err.message
          : 'Unable to validate contract address.'
    return { ok: false, reason: message }
  }
}

export const REGION_TO_ENUM = {
  'hong-kong-island': 0,
  kowloon: 1,
  'new-territories': 2,
} as const

export const REGION_LABELS = {
  'hong-kong-island': 'Hong Kong Island',
  kowloon: 'Kowloon',
  'new-territories': 'New Territories',
} as const
