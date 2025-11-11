#!/usr/bin/env bash
# Exports application metadata into a configuration file.
if [ -n "$1" ]; then
    suffix="-${1}"
fi

if [ -n "$2" ]; then
    region="${2}"
else
    region="us-east-1"
fi

apiId=$(aws apigateway get-rest-apis --region ${region} | jq -r '.items[] | select(.name=="raid-log'${suffix}'") | .id')
apiUrl='https://'${apiId}'.execute-api.'${region}'.amazonaws.com'
accountId=$(aws sts get-caller-identity | jq -r '.Account')
useCentralMT=$(cat cdk.json | jq -r '.context | .targetAccountConfig[]? // {} | select(.accountId == "'${accountId}'") // {} | .useCentralMultiTenancy // "false"')
cat > exports.json <<EOL
{
    "ApiUrl": "${apiUrl}",
    "UseCentralMultiTenancy": ${useCentralMT}
}
EOL
echo "==============="
echo ":page_facing_up: exports.json"
echo "==============="
echo ""
cat exports.json
echo ""