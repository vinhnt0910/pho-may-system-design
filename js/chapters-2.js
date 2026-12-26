// Phần 2: từ dữ liệu đến câu trả lời (chương 10 đến 15)
CHAPTERS.push(
{
  title: 'Bản tổng kết lúc nửa đêm', tech: 'Orchestration, retry và backfill',
  hook: 'Job hỏng giữa chừng, chạy lại thì xong. Nhưng doanh thu bỗng đẹp một cách đáng ngờ.',
  story: `
<p>Từ ngày có sổ riêng, chị Thu đòi thêm: mỗi sáng mở máy ra phải có sẵn bảng doanh thu hôm trước. Khoa viết một script, hẹn chạy lúc nửa đêm, rồi đi ngủ.</p>
<p>Quán cũng vừa nhận Vy, sinh viên thực tập. Tuần đầu tiên, Vy được giao một việc nhẹ nhàng: sáng nào cũng ngó xem job có chạy không.</p>
<p>Đến ngày mùng sáu, job chết khi mới ghi được nửa số đơn. Vy làm điều ai cũng làm: bấm chạy lại. Màn hình xanh. Em thở phào.</p>
<p>Mười giờ, cô Mây bước vào, mặt rạng rỡ: “Hôm qua bán gấp rưỡi ngày thường! Thưởng cho cả bếp!”</p>
<p>Bác Đạt gãi đầu: “Hôm qua mưa, tôi còn về sớm mà?”</p>
<p>Vy tái mặt. Nửa số đơn đã ghi từ lần đầu, rồi lần sau <i>cộng thêm</i> toàn bộ. Khoa kéo ghế ngồi cạnh: “Em không sai. Cái script sai. Một việc chạy lúc nửa đêm thì chắc chắn có ngày phải chạy lại, nên nó phải chịu được chuyện đó. Đừng dặn nó ‘ghi thêm vào’. Dặn nó ‘xóa trang mùng sáu rồi viết lại trang mùng sáu’.”</p>
<p>“Thế nếu ba hôm sau em mới chạy lại?” Vy hỏi. “Script lấy ‘ngày hôm qua’ theo đồng hồ.”</p>
<p>Khoa ngừng tay. Em thực tập vừa tìm ra lỗi thứ hai.</p>`,
  simTitle: 'Chạy lại ngày hỏng và xem sổ còn đúng không',
  map: [['Hẹn giờ nửa đêm','Scheduler (Airflow, Prefect)'],['Trang mùng sáu','Partition theo ngày'],['Ghi thêm vào','Append'],['Xóa trang rồi viết lại','Overwrite partition / delete + insert'],['“Hôm qua” theo đồng hồ','datetime.now(), không tái lập được'],['Ngày ghi trên tờ lệnh','Logical date / data interval'],['Viết lại nhiều trang cũ','Backfill']],
  points: ['<b>Mỗi task là một hàm của khoảng thời gian.</b> Cùng input và cùng ngày thì chạy bao nhiêu lần cũng ra cùng một partition. Đây là idempotency của chương 5, áp vào data.','<b>Không gọi now() trong task.</b> Lấy ngày từ scheduler. Nếu không, retry sau nửa đêm hoặc backfill sẽ lấy nhầm ngày.','<b>Xóa và ghi phải atomic.</b> Dùng một transaction, hoặc ghi ra bảng tạm rồi swap. Nếu không, người đọc sẽ thấy trang trắng.','<b>Airflow hay Prefect?</b> Airflow mạnh về lịch chạy và backfill, nhiều connector, nhưng nặng vận hành. Prefect gần Python thuần, hợp team nhỏ. Cron là đủ khi chỉ có vài job không phụ thuộc nhau.'],
  file: 'dags/daily_revenue.py (Airflow 3)',
  code: `import pendulum
from airflow.sdk import dag, task
from airflow.timetables.interval import CronDataIntervalTimetable

TZ = "Asia/Ho_Chi_Minh"

@dag(
    # Airflow 3: cron dạng chuỗi mặc định không tạo data interval, nên khai báo rõ
    schedule=CronDataIntervalTimetable("0 0 * * *", timezone=TZ),
    start_date=pendulum.datetime(2026, 1, 1, tz=TZ),
    catchup=False,
    max_active_runs=1,
    default_args={"retries": 3, "retry_delay": pendulum.duration(minutes=5)},
)
def daily_revenue():
    @task
    def build_day(data_interval_start=None):
        from warehouse import connect          # helper của bạn, trả về DB-API connection

        day = data_interval_start.in_timezone(TZ).to_date_string()  # không dùng now()
        with connect() as conn:                # một transaction: lỗi thì rollback cả hai
            cur = conn.cursor()
            cur.execute("DELETE FROM mart.daily_revenue WHERE day = %s", (day,))
            cur.execute(
                """
                INSERT INTO mart.daily_revenue (day, branch_id, revenue)
                SELECT CAST(ordered_at AS DATE), branch_id, SUM(amount)
                FROM   dw.orders
                WHERE  CAST(ordered_at AS DATE) = %s AND NOT is_deleted
                GROUP  BY 1, 2
                """,
                (day,),
            )

    build_day()

daily_revenue()`,
  quiz: [{q:'Công thức tính doanh thu vừa đổi, cần tính lại 90 ngày. Task đang dùng INSERT ... WHERE day = CURRENT_DATE - 1. Phải sửa gì trước khi backfill?',a:['Nhận ngày từ scheduler, và overwrite partition thay vì chỉ INSERT','Chỉ cần tăng số retry','TRUNCATE cả bảng rồi chạy task 90 lần'],c:0,e:'CURRENT_DATE khiến cả 90 lượt chạy đều tính cùng một ngày. INSERT thì cộng dồn lên dữ liệu cũ. TRUNCATE không sửa được lỗi ngày, lại làm dashboard trắng trong lúc chạy.'}]
},
{
  title: 'Shipper dưới tầng hầm', tech: 'Event time, watermark và dữ liệu đến muộn',
  hook: 'Đơn giao lúc 11:57 nhưng 12:25 mới báo về. Nó thuộc về giờ nào?',
  story: `
<p>Cô Mây muốn biết <i>ngay trong trưa</i> cứ mười phút giao được bao nhiêu đơn, để còn điều thêm shipper.</p>
<p>Vy làm một cái bảng: đơn nào báo về thì cộng vào ô của mười phút hiện tại. Bảng chạy ro ro đến 12:25. Đột nhiên ô 12:20 nhảy vọt gấp ba.</p>
<p>“Bùng nổ đơn!” Hiền reo lên, và gọi thêm bốn shipper. Bốn người đến, đứng chơi.</p>
<p>Hóa ra anh Long vừa đi giao cho tòa nhà đối diện, gần nửa tiếng lên xuống ở tầng hầm không có sóng. Lên mặt đất, điện thoại anh gửi một loạt “đã giao” cùng lúc.</p>
<p>“Phải xếp theo giờ anh ấy <i>giao</i>, không phải giờ mình <i>nghe tin</i>,” Vy nói, rồi khựng lại. “Nhưng thế thì bao giờ em mới được chốt ô 11:40? Lỡ còn ai dưới hầm?”</p>
<p>“Không bao giờ chắc được,” Khoa đáp. “Em phải tự chọn: đợi thêm mấy phút rồi chốt. Đợi lâu thì số đúng mà cô Mây sốt ruột. Đợi ngắn thì nhanh mà thiếu.”</p>
<p>Vy viết lên bảng hai dòng. Dòng trên: <i>số tạm, cập nhật liên tục.</i> Dòng dưới: <i>số chốt, sau bốn mươi lăm phút.</i> Cô Mây nhìn dòng trên để điều người. Chị Thu chỉ nhìn dòng dưới.</p>`,
  simTitle: 'Chọn xem đợi bao lâu thì chốt sổ',
  map: [['Giờ anh Long giao','Event time'],['Giờ quán nghe tin','Processing time'],['Ô mười phút','Tumbling window'],['Đợi thêm rồi mới chốt','Watermark / allowed lateness'],['Số tạm và số chốt','Early result và final result'],['Tin báo sau khi đã chốt','Late event: bỏ, hoặc đưa ra luồng riêng']],
  points: ['<b>Mặc định dùng event time</b> cho số liệu nghiệp vụ. Processing time chỉ hợp để theo dõi chính pipeline, ví dụ tốc độ nhận tin.','<b>Watermark là đánh đổi giữa đúng và nhanh.</b> Hãy đo phân phối độ trễ thật rồi chọn theo p99, đừng đoán.','<b>Đừng im lặng vứt dữ liệu muộn.</b> Đưa ra bảng riêng, đếm và cảnh báo, rồi để batch cuối ngày sửa lại.','<b>Batch cũng gặp chuyện này.</b> Cách đơn giản: mỗi đêm tính lại cả 3 ngày gần nhất. Chạy được nhờ task ở chương 10 đã idempotent.'],
  file: 'deliveries_stream.py (Spark Structured Streaming)',
  code: `from pyspark.sql import SparkSession, functions as F

spark = SparkSession.builder.appName("deliveries").getOrCreate()

events = (
    spark.readStream.format("kafka")
    .option("kafka.bootstrap.servers", "kafka:9092")
    .option("subscribe", "deliveries")
    .load()
    .select(F.from_json(F.col("value").cast("string"),
                        "delivery_id STRING, branch_id INT, delivered_at TIMESTAMP").alias("e"))
    .select("e.*")
)

per_window = (
    events
    # Watermark = delivered_at lớn nhất đã thấy, trừ đi 45 phút
    .withWatermark("delivered_at", "45 minutes")
    .dropDuplicatesWithinWatermark(["delivery_id"])      # Kafka có thể gửi lặp
    .groupBy(F.window("delivered_at", "10 minutes"), "branch_id")
    .count()
)

(
    per_window.writeStream
    .outputMode("append")                                # chỉ phát ra khi cửa sổ đã chốt
    .option("checkpointLocation", "s3://pho-may/checkpoints/deliveries")
    .toTable("mart.deliveries_10m")
    .awaitTermination()
)`,
  quiz: [{q:'99% event đến trong 2 phút, 1% đến muộn tới 6 giờ vì app offline. Dashboard cần cập nhật mỗi phút, kế toán cần số đúng tuyệt đối. Chọn gì?',a:['Watermark 6 giờ cho tất cả','Chuyển sang processing time cho đơn giản','Watermark vài phút cho dashboard, batch hằng ngày tính lại số chốt cho kế toán'],c:2,e:'Hai người dùng có hai yêu cầu khác nhau về độ đúng và độ nhanh. Ép chung một watermark thì một bên chịu thiệt. Watermark dài còn làm state phình to trong memory.'}]
},
{
  title: 'Kho hộp hóa đơn', tech: 'Parquet, partition và small files',
  hook: 'Hộp quá to thì phải lục, hộp quá nhỏ thì mất cả ngày mở nắp.',
  story: `
<p>Ba năm hóa đơn chuyển hết sang kho mới, thuê theo chỗ, rẻ hơn hẳn. Đổi lại, mỗi lần tra, người ở kho tính tiền theo số giấy phải lật.</p>
<p>Lần đầu, Khoa đổ tất cả vào một đống. Chị Thu hỏi doanh thu ngày hai mươi tháng mười, người ở kho lật cả ba năm. Hóa đơn tiền kho cuối tháng làm cô Mây phải ngồi xuống ghế.</p>
<p>“Mỗi ngày một ngăn,” Khoa sửa. Lần sau hỏi ngày nào chỉ lật ngăn ngày đó. Tiền giảm cả nghìn lần.</p>
<p>Vy hăng hái đi thêm bước nữa: “Vậy chia nhỏ hơn, mỗi ngày mỗi <i>khách</i> một phong bì, càng nhỏ càng nhanh chứ ạ?”</p>
<p>Hôm sau chị Thu lại hỏi doanh thu một ngày. Người ở kho gọi điện, giọng mệt mỏi: “Hai mươi nghìn phong bì. Mỗi cái có đúng một tờ. Tôi không mệt vì đọc, tôi mệt vì <i>bóc</i>.”</p>
<p>Vy ngồi dồn lại cả buổi chiều, mỗi ngày còn tám hộp đầy. Em dán lên nắp mỗi hộp một tờ giấy: hóa đơn nhỏ nhất bao nhiêu, lớn nhất bao nhiêu, từ cơ sở nào đến cơ sở nào.</p>
<p>“Để làm gì?” bác Đạt hỏi.</p>
<p>“Để người ta đọc nắp là biết khỏi cần mở.”</p>`,
  simTitle: 'Tìm cỡ hộp vừa phải cho câu hỏi một ngày',
  map: [['Kho thuê theo chỗ','Object storage (S3, GCS)'],['Mỗi ngày một ngăn','Partition by date'],['Chỉ lật ngăn cần tìm','Partition pruning'],['Hai mươi nghìn phong bì','Small files problem'],['Dồn lại thành hộp đầy','Compaction (OPTIMIZE)'],['Tờ giấy dán trên nắp','Min/max statistics trong Parquet footer']],
  points: ['<b>Partition theo cột có ít giá trị và hay nằm trong WHERE,</b> thường là ngày. Đừng partition theo customer_id. Muốn lọc theo nó thì sort hoặc cluster bên trong file.','<b>Cỡ file nên khoảng 128 MB đến 1 GB.</b> Nếu một partition không đủ một file như vậy, partition đang quá mịn, hãy chuyển từ ngày sang tháng.','<b>Streaming đẻ ra file nhỏ</b> ở mỗi micro-batch. Lên lịch compaction, đừng đợi query chậm mới làm.','<b>Delta Lake và Iceberg</b> thêm transaction log lên trên Parquet: có ACID, MERGE, time travel. Parquet trần không cho sửa một dòng một cách an toàn.'],
  file: 'write_orders.py (DuckDB, chạy được ngay trên máy)',
  code: `from pathlib import Path

import duckdb

Path("lake").mkdir(exist_ok=True)
con = duckdb.connect()

# Dữ liệu mẫu: 2 triệu đơn trong 10 ngày
con.execute("""
    CREATE TABLE orders AS
    SELECT i AS order_id,
           (i % 12) + 1 AS branch_id,
           DATE '2026-10-15' + CAST(i % 10 AS INTEGER) AS order_date,
           40000 + (i % 5) * 5000 AS amount
    FROM range(2000000) t(i)
""")

# Partition theo ngày. Sort theo cơ sở để min/max của row group có ích
con.execute("""
    COPY (SELECT * FROM orders ORDER BY order_date, branch_id)
    TO 'lake/orders'
    (FORMAT parquet, PARTITION_BY (order_date), COMPRESSION zstd, OVERWRITE_OR_IGNORE)
""")

query = """
    SELECT branch_id, SUM(amount) AS revenue
    FROM   read_parquet('lake/orders/**/*.parquet', hive_partitioning = true)
    WHERE  order_date = DATE '2026-10-20'
    GROUP  BY branch_id ORDER BY branch_id
"""
print(con.sql(query))

# Kiểm tra pruning: tìm dòng "Scanning Files: 1/10"
print(con.execute("EXPLAIN ANALYZE " + query).fetchone()[1])`,
  quiz: [{q:'Bảng 50 GB, partition theo (ngày, cơ sở, giờ), trải 3 năm với 12 cơ sở. Query theo ngày rất chậm dù pruning vẫn hoạt động. Nguyên nhân?',a:['Trung bình mỗi file chỉ khoảng 160 KB, tốn thời gian mở file hơn đọc','Thiếu index trên cột ngày','Parquet không hợp với dữ liệu 50 GB'],c:0,e:'1.095 ngày × 12 × 24 ≈ 315.000 partition. 50 GB chia ra còn khoảng 160 KB mỗi partition. Với cỡ bảng này, partition theo tháng rồi sort theo ngày là đủ.'}]
},
{
  title: 'Bát phở bốn mươi lăm triệu', tech: 'Data quality và data contract',
  hook: 'Không job nào báo lỗi. Chỉ có con số là sai một nghìn lần.',
  story: `
<p>Sáng thứ Tư, bảng doanh thu báo cơ sở Cầu Giấy bán được tám mươi chín tỷ một ngày. Pipeline xanh từ đầu đến cuối.</p>
<p>Cô Mây gọi Khoa: “Hoặc là nhà mình vừa mua được Hồ Gươm, hoặc là máy hỏng.”</p>
<p>Lần ngược lại, Vy tìm ra thủ phạm. Đội làm app vừa dọn code, đổi cột giá từ <i>nghìn đồng</i> sang <i>đồng</i>. Bát phở 45 thành 45.000. Với họ, đó là một cải tiến nhỏ, ghi đúng một dòng trong commit. Với kho dữ liệu, số vẫn là số, kiểu dữ liệu không đổi, chẳng có gì để báo lỗi.</p>
<p>“Bên em có biết bên chị đang dùng cột đó đâu,” bạn làm app phân trần. Bạn ấy nói đúng.</p>
<p>Vy đặt một cái cân ở cửa kho. Giỏ hàng nào nặng lệch hẳn so với mọi hôm thì để riêng ngoài sân, gọi người ra xem, chưa cho vào.</p>
<p>Thứ Bảy, cân réo ầm ĩ. Quán chỉ đơn giản là đông khách cuối tuần. Chủ nhật lại réo. Sang tuần sau, tiếng réo vang lên và không ai buồn ngẩng đầu.</p>
<p>“Cân réo bừa còn tệ hơn không có cân,” Khoa nhận xét. Vy gật đầu, sửa một dòng: <i>so thứ Bảy với thứ Bảy.</i></p>`,
  simTitle: 'Chỉnh cái cân để bắt lỗi mà không réo bừa',
  map: [['Nghìn đồng thành đồng','Semantic change, schema không đổi'],['Cái cân ở cửa','Data quality check (dbt test, Great Expectations)'],['Để riêng ngoài sân','Quarantine / circuit breaker cho data'],['Cân réo bừa','False positive, alert fatigue'],['So thứ Bảy với thứ Bảy','Baseline theo mùa vụ'],['Hai đội thỏa thuận trước','Data contract']],
  points: ['<b>Kiểm bốn thứ trước tiên:</b> freshness (dữ liệu có đến không), volume (số dòng), null và unique ở khóa, phân phối của cột quan trọng.','<b>Chặn hay chỉ cảnh báo?</b> Chặn với lỗi chắc chắn như khóa trùng hoặc số âm. Cảnh báo với lỗi thống kê. Dữ liệu cũ một ngày thường tốt hơn dữ liệu sai.','<b>Data contract</b> đẩy việc kiểm tra về phía người tạo dữ liệu: schema, đơn vị, ý nghĩa nằm trong repo của họ, và CI fail khi đổi mà chưa thống nhất.','<b>Đặt đơn vị vào tên cột:</b> amount_vnd, weight_gram. Cách phòng lỗi rẻ nhất chương này.'],
  file: 'quality_gate.py',
  code: `from datetime import date, timedelta
from statistics import median


class QualityError(Exception):
    """Chặn bước publish, giữ nguyên partition tốt gần nhất."""


def check_revenue(history: dict[date, float], day: date, value: float,
                  tolerance: float = 0.35) -> None:
    # Luật cứng: luôn sai, bất kể lịch sử
    if value <= 0:
        raise QualityError(f"{day}: doanh thu {value} không hợp lệ")

    # Luật thống kê: so với cùng thứ trong 4 tuần gần nhất
    same_weekday = [history[d] for w in range(1, 5)
                    if (d := day - timedelta(weeks=w)) in history]
    if len(same_weekday) < 2:
        return                                  # chưa đủ lịch sử để kết luận

    base = median(same_weekday)                 # median ít bị một ngày bất thường kéo lệch
    drift = value / base - 1
    if abs(drift) > tolerance:
        raise QualityError(f"{day}: lệch {drift:+.0%} so với mức thường {base:,.0f}")


# Write-audit-publish: ghi staging → check_revenue(...) → đạt thì mới swap sang mart`,
  quiz: [{q:'Upstream đổi cột status từ "PAID" thành "paid". Pipeline vẫn chạy xanh, nhưng doanh thu bằng 0 vì WHERE status = \'PAID\'. Cách phòng nào bắt được lỗi sớm nhất?',a:['Bọc query trong UPPER(status)','Tăng số retry của job','Contract test trong CI của upstream, kèm accepted_values check ở đầu vào'],c:2,e:'UPPER chỉ vá đúng một trường hợp này, mai họ đổi thành "completed" là lại hỏng. Contract chặn trước khi deploy, còn accepted_values là lưới thứ hai nếu lọt qua.'}]
},
{
  title: 'Cắt cuốn sổ công thức', tech: 'Chuẩn bị dữ liệu cho RAG: chunking',
  hook: 'Trợ lý trả lời rất tự tin: hầm xương phở bò ba tiếng. Đó là công thức phở gà.',
  story: `
<p>Mười hai cơ sở, ba mươi đầu bếp mới, ngày nào cũng gọi hỏi bác Đạt. Hầm bao lâu? Chần mấy phút? Khách dị ứng cá thì sao? Bác tắt điện thoại lúc chín giờ tối, và mười giờ thì có người đến gõ cửa.</p>
<p>Khoa dựng một trợ lý. Nó không thuộc lòng gì cả, chỉ biết tra sổ: ai hỏi thì tìm mẩu giấy liên quan nhất trong sổ công thức của bác, đọc, rồi trả lời theo mẩu đó.</p>
<p>Để dễ tìm, phải cắt sổ thành từng mẩu. Khoa cắt đều tay, cứ mấy chục chữ một mẩu.</p>
<p>Hôm sau, cơ sở Hà Đông phục vụ một nồi phở bò nhạt như nước lã. “Trợ lý bảo hầm ba tiếng!”</p>
<p>Bác Đạt nhặt mẩu giấy lên đọc: “<i>Hầm tiếp xương gà trong ba tiếng…</i> Đúng chữ tôi viết. Nhưng cái đầu đề ‘Phở gà’ nằm ở mẩu khác rồi.” Bác nhìn Khoa. “Cậu cắt sổ kiểu gì mà cắt lìa cái tên món ra khỏi món?”</p>
<p>Vy đề nghị cắt theo từng món, và mẩu nào cũng chép lại tên món lên đầu. “Thế thì để nguyên cả cuốn cho chắc?” cô Mây hỏi.</p>
<p>“Thì lần nào hỏi cũng phải đọc cả cuốn,” Khoa nói. “Vừa tốn, vừa dễ lẫn món nọ sang món kia.”</p>`,
  simTitle: 'Cắt sổ của bác Đạt rồi hỏi thử',
  map: [['Trợ lý tra sổ','RAG (Retrieval-Augmented Generation)'],['Mẩu giấy','Chunk'],['Cắt đều tay','Fixed-size chunking'],['Hai mẩu chờm lên nhau','Overlap'],['Cắt theo từng món','Structure-aware chunking'],['Chép tên món lên đầu mẩu','Contextual header'],['Đọc cả cuốn mỗi lần','Nhồi cả tài liệu vào context']],
  points: ['<b>Phần lớn lỗi RAG nằm ở retrieval,</b> không phải ở model. Trước khi đổi model, hãy in ra các chunk đã lấy được và tự đọc.','<b>Bắt đầu đơn giản:</b> cắt theo heading, trong heading thì cắt theo đoạn, tối đa vài trăm token, chép heading vào đầu mỗi chunk. Sau đó mới tinh chỉnh bằng số đo.','<b>Overlap là miếng vá</b> cho việc cắt mù. Nó cứu câu bị cắt đôi, nhưng không trả lại được cái heading nằm cách đó mười câu.','<b>Giữ metadata:</b> nguồn, mục, ngày sửa, quyền đọc. Có metadata mới lọc và trích dẫn được. Có content hash thì khi CDC báo tài liệu đổi, chỉ cần embed lại chunk đã đổi.'],
  file: 'chunking.py',
  code: `import hashlib
import re


def chunk_markdown(text: str, source: str, max_words: int = 200) -> list[dict]:
    """Cắt theo heading, rồi theo câu. Chunk nào cũng mang theo heading của nó."""
    chunks = []
    for section in re.split(r"(?m)^(?=## )", text):
        if not section.strip():
            continue
        first, _, rest = section.partition("\\n")
        heading, body = (first[3:].strip(), rest) if first.startswith("## ") else ("", section)

        buf: list[str] = []
        for sentence in re.split(r"(?<=[.!?])\\s+", body.strip()):
            if buf and len(" ".join([*buf, sentence]).split()) > max_words:
                chunks.append(_make(heading, buf, source))
                buf = []
            buf.append(sentence)               # không bao giờ cắt giữa câu
        if any(buf):
            chunks.append(_make(heading, buf, source))
    return chunks


def _make(heading: str, sentences: list[str], source: str) -> dict:
    text = f"{heading}\\n{' '.join(sentences)}".strip()
    # Hash không đổi thì khỏi embed lại, tiết kiệm phần lớn chi phí khi re-index
    digest = hashlib.sha256(f"{source}\\n{text}".encode()).hexdigest()
    return {"id": digest[:16], "text": text, "heading": heading, "source": source}`,
  quiz: [{q:'Bot trả lời sai hạn bảo hành. Bạn in ra top-5 chunk thì thấy đúng câu “Thời hạn là 12 tháng”, nhưng chunk không cho biết của sản phẩm nào. Sửa gì trước?',a:['Đưa tên sản phẩm và heading vào từng chunk rồi index lại','Đổi sang model lớn hơn','Tăng top-k từ 5 lên 50'],c:0,e:'Thông tin định danh đã mất ngay từ lúc cắt, nên model nào cũng phải đoán. Tăng top-k còn kéo thêm nhiều câu “thời hạn là…” của sản phẩm khác vào.'}]
},
{
  title: 'Hai người tìm sách', tech: 'Hybrid search, RRF và biết nói không biết',
  hook: 'Một người nhớ từng chữ, một người hiểu ý. Phải nghe ai?',
  story: `
<p>Trợ lý được đưa lên app cho khách dùng. Ngày đầu, khách gõ: “P07 giá bao nhiêu?” Trợ lý đáp: “Dạ năm mươi nghìn ạ.” Đó là giá món P01.</p>
<p>“Nó tìm theo <i>ý</i>,” Khoa giải thích. “Với nó, P07 với P01 trông na ná nhau, đều là mã món phở.”</p>
<p>Vy nhớ đến Hiền, người thuộc lòng từng mã món. Em làm thêm một người tìm thứ hai, chỉ dò đúng chữ. P07 ra ngay lập tức. Nhưng rồi có khách hỏi: “Trời rét ăn gì cho ấm người?” Người dò chữ lật cả sổ, không mẩu nào có chữ “rét”. Tay trắng.</p>
<p>“Mỗi người mù một bên,” cô Mây nói. “Thì hỏi cả hai. Ai được cả hai người xếp hạng cao thì chọn.”</p>
<p>Vy định cộng điểm của họ lại, nhưng một người chấm thang mười, người kia chấm thang một. Cuối cùng em bỏ điểm, chỉ cộng <i>thứ hạng</i>.</p>
<p>Rồi một vị khách hỏi: “Quán có chỗ gửi ô tô không?” Cuốn sổ không có chữ nào về việc đó. Trợ lý vẫn lấy ra mẩu gần nhất, và vui vẻ bịa ra một bãi xe.</p>
<p>Tối hôm ấy, vị khách lái ba vòng quanh ngõ. Cô Mây ra tận nơi xin lỗi, rồi quay vào bảo Khoa: “Nhân viên mới của cô, đứa nào không biết mà nói ‘để em hỏi lại’ thì cô giữ. Đứa nào bịa thì cô cho nghỉ. Dạy nó câu đó trước đi.”</p>
<p>Khoa thêm một dòng cuối. Quán phở nhỏ đầu ngõ, giờ đã biết xếp hàng, biết nhớ, biết đếm, vừa học được điều khó nhất: biết mình không biết.</p>`,
  simTitle: 'Hỏi bốn câu, đổi cách tìm',
  map: [['Người dò đúng chữ','BM25 / full-text search'],['Người hiểu ý','Vector search trên embedding'],['Cộng thứ hạng, bỏ điểm','Reciprocal Rank Fusion (RRF)'],['Số mẩu đưa cho trợ lý','Top-k'],['“Để em hỏi lại”','Abstain khi điểm liên quan thấp'],['Danh sách câu hỏi mẫu của Vy','Golden set để đo recall@k']],
  points: ['<b>BM25 giỏi mã, tên riêng, số.</b> Vector giỏi cách diễn đạt khác chữ. Hybrid là mặc định hợp lý, và Qdrant, Elasticsearch, Pinecone đều hỗ trợ.','<b>RRF chỉ dùng thứ hạng,</b> nên không phải chuẩn hóa điểm. Cũng vì vậy điểm RRF <i>không</i> nói được kết quả có liên quan hay không. Muốn đặt ngưỡng từ chối, dùng điểm similarity hoặc reranker.','<b>Reranker</b> (cross-encoder) đọc cả câu hỏi lẫn chunk, chính xác hơn nhưng chậm. Lấy top 50 bằng hybrid rồi rerank còn 5.','<b>Đo retrieval riêng, câu trả lời riêng.</b> Khoảng 50 câu hỏi thật kèm chunk đúng là đủ để tính recall@k. Thêm cả câu mà tài liệu <i>không</i> có đáp án.','<b>Tiếng Việt:</b> thử tách từ (“nước_dùng”) cho BM25, và chọn embedding đa ngôn ngữ. Đo trên golden set của bạn rồi mới quyết.'],
  file: 'hybrid.py',
  code: `from collections import defaultdict

RRF_K = 60  # hằng số phổ biến, giảm bớt chênh lệch giữa các hạng đầu


def rrf(*rankings: list[str]) -> list[str]:
    """Gộp nhiều danh sách id đã xếp hạng. Không cần điểm cùng thang đo."""
    score: dict[str, float] = defaultdict(float)
    for ranking in rankings:
        for rank, doc_id in enumerate(ranking, start=1):
            score[doc_id] += 1 / (RRF_K + rank)
    return sorted(score, key=score.get, reverse=True)


def retrieve(query: str, bm25, vectors, k: int = 5, min_sim: float = 0.5) -> list[str]:
    lexical = bm25.search(query, limit=50)        # -> [id, ...]
    semantic = vectors.search(query, limit=50)    # -> [(id, cosine), ...]

    # Ngưỡng đặt trên cosine, không đặt trên điểm RRF. Hiệu chỉnh bằng golden set
    if not semantic or semantic[0][1] < min_sim:
        return []                                 # nơi gọi trả lời: "Để em hỏi lại quán ạ"

    return rrf(lexical, [doc_id for doc_id, _ in semantic])[:k]


def recall_at_k(golden: list[tuple[str, str]], search, k: int = 5) -> float:
    """golden = [(câu hỏi, id chunk đúng), ...]"""
    return sum(want in search(q)[:k] for q, want in golden) / len(golden)`,
  quiz: [{q:'Recall@5 là 95%, nhưng người dùng vẫn chê câu trả lời sai. Bước hợp lý tiếp theo?',a:['Tăng top-k lên 20 để chắc ăn','Đổi vector database','Đo riêng bước sinh câu trả lời: câu trả lời có bám vào chunk đã lấy không'],c:2,e:'Retrieval đã lấy đúng chunk trong 95% trường hợp, nên lỗi còn lại chủ yếu nằm ở prompt, cách trình bày context hoặc ở model. Cũng nên xem golden set có giống câu hỏi thật của người dùng không.'}]
});
