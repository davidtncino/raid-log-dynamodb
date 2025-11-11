#!/usr/bin/env bash
# Exports the raid-log API Open API Spec documentation.

if [ -n "$1" ]; then
    suffix="-${1}"
fi
if [ -n "$2" ]; then
    stageName="${2}"
else
    stageName="blue"
fi

apiId=$(aws apigateway get-rest-apis | jq -r '.items[] | select(.name=="raid-log'${suffix}'") | .id')

aws apigateway create-documentation-version --rest-api-id "${apiId}" --stage-name "${stageName}" --documentation-version "$(date +'%m-%d-%Y-%H-%M')"
aws apigateway get-export --rest-api-id "${apiId}" --stage-name "${stageName}" --export-type oas30 docs/raid-log-api.oas30.json

echo "==============="
echo "📄 raid-log-api.oas30.json"
echo "==============="
echo ""
cat docs/raid-log-api.oas30.json
echo ""
