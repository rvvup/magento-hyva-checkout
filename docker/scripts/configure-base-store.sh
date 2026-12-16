echo "Running configure-base-store.sh"

cd /bitnami/magento
composer config repositories.magento composer https://repo.magento.com/
composer config http-basic.repo.magento.com $MAGENTO_REPO_PUBLIC_KEY $MAGENTO_REPO_PRIVATE_KEY
composer config minimum-stability dev
bin/magento config:set currency/options/allow GBP,USD
bin/magento config:set currency/options/base GBP
bin/magento config:set currency/options/default GBP
bin/magento config:set general/country/default GB
bin/magento config:set shipping/origin/country_id GB
bin/magento config:set general/locale/timezone Europe/London
bin/magento config:set general/locale/code en_GB
# The test store is served over plain HTTP. Rvvup returns the shopper to the store from the pay by bank journey
# through URLs built from the secure base URL, which Bitnami defaults to https on the same port and nothing serves.
bin/magento config:set web/secure/base_url "http://$MAGENTO_HOST/"
bin/magento config:set carriers/freeshipping/active 1
if [ "$RVVUP_HYVA_CHECKOUT_VERSION" == "local" ]; then
  bin/magento deploy:mode:set developer
  # Disable opcache
  sed -i 's/^opcache\.enable *= *1/opcache.enable = 0/' /opt/bitnami/php/etc/php.ini
  sed -i 's/^opcache\.enable_cli *= *1/opcache.enable_cli = 0/' /opt/bitnami/php/etc/php.ini

  composer config allow-plugins.wikimedia/composer-merge-plugin true
  composer require wikimedia/composer-merge-plugin
fi
echo "Configuring SMTP settings to point to $MAGENTO_SMTP_HOST:$MAGENTO_SMTP_PORT"
bin/magento config:set system/smtp/disable 0
bin/magento config:set system/smtp/transport smtp
bin/magento config:set system/smtp/host $MAGENTO_SMTP_HOST
bin/magento config:set system/smtp/port $MAGENTO_SMTP_PORT

bin/magento sampledata:deploy
