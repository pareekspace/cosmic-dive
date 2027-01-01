# From project root, redirect stdout to vN/candidate.txt. Excludes the record and test reports.
require 'digest'
paths = File.readlines('tasks/SS-04A/v1/candidate.txt').map{|line| line.match(/^SHA256\((.+)\)=/)[1]}
paths.concat Dir['cache/jpl/orientation-{199,299,599,699,799,899}-*.json','public/verify-*',
                 'tasks/SS-04B/*.{rb,py,mjs,json}','tasks/SS-04B/{gazetteer,crops}/*']
paths.uniq.sort.each{|f| puts "SHA256(#{f})= #{Digest::SHA256.file(f).hexdigest}"}
