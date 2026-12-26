# Renders every peak in peaks.json that is not finished, one at a time.
cd "$(dirname "$0")"
for n in ${*:-matterhorn k2 denali aconcagua korab}; do
  o=$(python -c "import json,sys;p=json.load(open('peaks.json',encoding='utf8'))[sys.argv[1]];print(p['grid'],*(f'{k}={v}' for k,v in p['o'].items()))" $n | tr -d '\r')
  echo "START $n $(date +%H:%M)"; bash shoot.sh $n $o; echo "END $n $(date +%H:%M)"
done
