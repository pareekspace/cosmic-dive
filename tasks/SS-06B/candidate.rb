# From project root, redirect stdout to vN/candidate.txt. Excludes the record and test reports.
require 'digest'
paths = File.readlines('tasks/SS-05C/v1/candidate.txt').map{|line| line.match(/^SHA256\((.+)\)=/)[1]}
paths.concat Dir['cache/jpl/*.json','acquisition/*.{rb,py,adql}','public/*.{js,json,html,css,wasm}','public/maps/*',
                 'public/ephemeris/*','tasks/SS-06B/*.{rb,py,mjs,json,txt}']
paths.uniq.sort.each{|f| puts "SHA256(#{f})= #{Digest::SHA256.file(f).hexdigest}"}
