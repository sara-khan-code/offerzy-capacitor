require 'json'

package = JSON.parse(File.read(File.join(__dir__, 'package.json')))
Pod::Spec.new do |s|
  s.name = 'OfferzyCapacitor'
  s.version = package['version']
  s.summary = package['description']
  s.homepage = 'https://offerzy.io'
  s.license = { :type => 'MIT', :file => 'LICENSE' }
  s.authors = package['author']
  s.source = { :http => "https://registry.npmjs.org/@offerzy/capacitor/-/capacitor-#{s.version}.tgz" }
  s.source_files = 'ios/Sources/**/*.swift'
  s.resource_bundles = { 'OfferzyPrivacy' => ['ios/Sources/OfferzySDK/PrivacyInfo.xcprivacy'] }
  s.ios.deployment_target = '15.0'
  s.swift_version = '5.9'
  s.frameworks = 'UIKit', 'WebKit', 'SafariServices', 'Network'
  s.dependency 'Capacitor', '>= 8.0', '< 10.0'
end
