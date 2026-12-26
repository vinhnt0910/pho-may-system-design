// Nguồn đọc thêm, cùng thứ tự với CHAPTERS. Mỗi nguồn: [link, tên, vì sao nên đọc]. Tất cả bằng tiếng Anh.
const READING = [
[
  ['https://brooker.co.za/blog/2021/08/05/utilization.html', 'Latency Sneaks Up On You (Marc Brooker)', 'Vì sao hàng chờ dài ra đột ngột khi server gần bận 100%. Ngắn, có công thức đơn giản.'],
  ['https://www.brendangregg.com/usemethod.html', 'The USE Method (Brendan Gregg)', 'Cách tìm nút thắt: với mỗi tài nguyên, xem utilization, saturation và errors.']
],
[
  ['https://learn.microsoft.com/en-us/aspnet/core/fundamentals/servers/yarp/load-balancing', 'YARP Load Balancing (Microsoft Learn)', 'Các policy có sẵn, và vì sao mặc định là PowerOfTwoChoices.'],
  ['https://aws.amazon.com/builders-library/implementing-health-checks/', 'Implementing health checks (Amazon Builders\' Library)', 'Health check nông hay sâu, và chuyện một dependency hỏng kéo cả cụm bị loại.']
],
[
  ['https://aws.amazon.com/builders-library/caching-challenges-and-strategies/', 'Caching challenges and strategies (Amazon Builders\' Library)', 'Khi hệ thống “nghiện” cache, và chuyện xảy ra lúc cache trống.'],
  ['https://learn.microsoft.com/en-us/aspnet/core/performance/caching/hybrid', 'HybridCache library in ASP.NET Core (Microsoft Learn)', 'Chống stampede có sẵn trong .NET, chỉ trong phạm vi một instance.']
],
[
  ['https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/', 'Avoiding insurmountable queue backlogs (Amazon Builders\' Library)', 'Vì sao nên theo dõi tuổi của message, và cách thoát ra khi hàng đợi đã quá dài.'],
  ['https://learn.microsoft.com/en-us/dotnet/core/extensions/channels', 'Channels (Microsoft Learn)', 'Bounded channel và các cách xử lý khi hàng đợi đầy.']
],
[
  ['https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/', 'Making retries safe with idempotent APIs (Amazon Builders\' Library)', 'Vì sao key phải do client tạo, và phải lưu cùng transaction với dữ liệu.'],
  ['https://docs.stripe.com/api/idempotent_requests', 'Idempotent requests (Stripe API)', 'Một API thanh toán thật quy định key thế nào: độ dài, thời hạn, và khi nội dung khác nhau.']
],
[
  ['https://jepsen.io/consistency/models', 'Consistency Models (Jepsen)', 'Bản đồ các mức consistency. Bấm vào từng mức để đọc định nghĩa.'],
  ['https://learn.microsoft.com/en-us/sql/database-engine/availability-groups/windows/configure-read-only-routing-for-an-availability-group-sql-server', 'Configure read-only routing (Microsoft Learn)', 'Cấu hình SQL Server để ApplicationIntent=ReadOnly thật sự đến replica.']
],
[
  ['https://www.allthingsdistributed.com/files/amazon-dynamo-sosp2007.pdf', 'Dynamo: Amazon\'s Highly Available Key-value Store (2007)', 'Paper kinh điển. Đọc phần partitioning về consistent hashing và virtual node trước.'],
  ['https://redis.io/docs/latest/operate/oss_and_stack/reference/cluster-spec/', 'Redis cluster specification', 'Một cách khác với vòng tròn hash: 16.384 slot cố định, chuyển slot giữa các node.']
],
[
  ['https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/', 'Timeouts, retries, and backoff with jitter (Amazon Builders\' Library)', 'Cách chọn timeout, và ví dụ retry ở năm tầng nhân tải lên 243 lần.'],
  ['https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience', 'Build resilient HTTP apps (Microsoft Learn)', 'AddStandardResilienceHandler gồm những lớp nào, theo thứ tự nào.']
],
[
  ['https://microservices.io/patterns/data/transactional-outbox.html', 'Transactional outbox (microservices.io)', 'Pattern gốc, kèm hai cách đẩy message ra ngoài và lý do consumer phải idempotent.'],
  ['https://debezium.io/documentation/reference/connectors/sqlserver.html', 'Debezium connector for SQL Server', 'CDC trên SQL Server: snapshot ban đầu, thứ tự event, thay đổi schema.']
],
[
  ['https://maximebeauchemin.medium.com/functional-data-engineering-a-modern-paradigm-for-batch-data-processing-2327ec32c42a', 'Functional Data Engineering (Maxime Beauchemin)', 'Người tạo ra Airflow giải thích vì sao mỗi task nên ghi đè trọn một partition.'],
  ['https://airflow.apache.org/docs/apache-airflow/stable/best-practices.html', 'Best Practices (Apache Airflow)', 'Coi task như một transaction, và đọc đúng partition thay vì “dữ liệu mới nhất”.']
],
[
  ['https://www.oreilly.com/radar/the-world-beyond-batch-streaming-101/', 'Streaming 101 (Tyler Akidau, O\'Reilly)', 'Event time và processing time, giải thích từ gốc. Nên đọc trước mọi tài liệu streaming khác.'],
  ['https://spark.apache.org/docs/latest/streaming/apis-on-dataframes-and-datasets.html', 'Structured Streaming Programming Guide (Apache Spark)', 'Tìm phần “Handling Late Data and Watermarking”, có hình từng bước.']
],
[
  ['https://duckdb.org/docs/2.0/guides/performance/file_formats', 'File Formats (DuckDB)', 'Row group và file nên to bao nhiêu, kèm số đo. Thử lại được ngay trên laptop.'],
  ['https://docs.delta.io/optimizations-oss/', 'Optimizations (Delta Lake)', 'Gộp file nhỏ bằng OPTIMIZE, Z-order và data skipping.']
],
[
  ['https://docs.getdbt.com/docs/build/data-tests', 'Add data tests to your DAG (dbt)', 'Bốn test có sẵn: unique, not_null, accepted_values, relationships.'],
  ['https://github.com/bitol-io/open-data-contract-standard', 'Open Data Contract Standard (Bitol)', 'Chuẩn mở để viết data contract bằng YAML, có ví dụ.']
],
[
  ['https://www.anthropic.com/engineering/contextual-retrieval', 'Contextual Retrieval (Anthropic)', 'Gắn thêm ngữ cảnh vào từng chunk trước khi index, kèm số đo tỉ lệ tìm trượt.'],
  ['https://www.pinecone.io/learn/chunking-strategies/', 'Chunking Strategies for LLM Applications (Pinecone)', 'So sánh các cách cắt, và cách chọn theo loại tài liệu.']
],
[
  ['https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf', 'Reciprocal Rank Fusion (Cormack và cộng sự, 2009)', 'Paper gốc của RRF, rất ngắn, và là nơi hằng số 60 xuất hiện.'],
  ['https://qdrant.tech/documentation/search/text-search/hybrid-search/', 'Hybrid Search (Qdrant)', 'Kết hợp dense và sparse vector trong một query.']
],
[
  ['https://raft.github.io/', 'The Raft Consensus Algorithm', 'Có mô phỏng chạy ngay trên trang: tắt vài node rồi xem cụm bầu leader mới.'],
  ['https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html', 'How to do distributed locking (Martin Kleppmann)', 'Vì sao lock có hạn vẫn chưa đủ, và fencing token giải quyết thế nào.'],
  ['https://github.blog/news-insights/company-news/oct21-post-incident-analysis/', 'October 21 post-incident analysis (GitHub)', 'Chuyện thật: mạng đứt 43 giây, hai bên đều có write riêng, mất hơn 24 giờ để khắc phục.']
],
[
  ['https://stripe.com/blog/rate-limiters', 'Scaling your API with rate limiters (Stripe)', 'Bốn loại limiter họ dùng thật, gồm cả load shedder giữ chỗ cho request quan trọng.'],
  ['https://learn.microsoft.com/en-us/aspnet/core/performance/rate-limit', 'Rate limiting middleware in ASP.NET Core (Microsoft Learn)', 'Đủ các thuật toán có sẵn, partition và OnRejected.'],
  ['https://aws.amazon.com/builders-library/using-load-shedding-to-avoid-overload/', 'Using load shedding to avoid overload (Amazon Builders\' Library)', 'Nên bỏ việc nào trước khi cả hệ thống quá tải.']
],
[
  ['https://sre.google/sre-book/monitoring-distributed-systems/', 'Monitoring Distributed Systems (Google SRE)', 'Bốn golden signals: latency, traffic, errors, saturation.'],
  ['https://sre.google/workbook/alerting-on-slos/', 'Alerting on SLOs (Google SRE Workbook)', 'Nguồn của các mốc burn rate 14,4 và 6 trong phần mô phỏng, tính cho SLO 99,9%.'],
  ['https://learn.microsoft.com/en-us/dotnet/core/diagnostics/observability-with-otel', '.NET observability with OpenTelemetry (Microsoft Learn)', 'Cài đặt trace, metrics và log cho ứng dụng .NET.']
],
[
  ['https://sre.google/workbook/non-abstract-design/', 'Non-Abstract Large System Design (Google SRE Workbook)', 'Google làm một bài thiết kế từ một máy đến nhiều máy, tính toán ở từng bước.'],
  ['https://github.com/donnemartin/system-design-primer', 'System Design Primer (GitHub)', 'Nhiều đề bài kèm lời giải để luyện tiếp sau chương này.']
]
];
