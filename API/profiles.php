<?php
// CORS
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit;
}

header("Content-Type: application/json");

require_once "db.php";

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed"]);
    exit;
}

/**
 * Map a DB row (snake_case) into the camelCase shape the React
 * components (Detail.jsx, search.jsx, home.jsx) already consume.
 */
function shapeProfile(array $row): array {
    $photoPreviews = array_values(array_filter([
        $row["photo1"] ?? null,
        $row["photo2"] ?? null,
        $row["photo3"] ?? null,
    ]));

    return [
        "id"                         => (int) $row["id"],
        "name"                       => $row["name"],
        "gender"                     => $row["gender"],
        "dob"                        => $row["dob"],
        "birthHour"                  => $row["birth_hour"],
        "birthMin"                   => $row["birth_min"],
        "birthAmPm"                  => $row["birth_ampm"],
        "placeBirth"                 => $row["place_birth"],
        "nativity"                   => $row["nativity"],
        "motherTongue"               => $row["mother_tongue"],
        "maritalStatus"              => $row["marital_status"],

        "fatherName"                 => $row["father_name"],
        "fatherAlive"                => $row["father_alive"],
        "fatherJob"                  => $row["father_job"],
        "motherName"                 => $row["mother_name"],
        "motherAlive"                => $row["mother_alive"],
        "motherJob"                  => $row["mother_job"],

        "sibMarriedEB"               => $row["sib_married_eb"],
        "sibMarriedYB"               => $row["sib_married_yb"],
        "sibMarriedES"               => $row["sib_married_es"],
        "sibMarriedYS"               => $row["sib_married_ys"],
        "sibUnmarriedEB"             => $row["sib_unmarried_eb"],
        "sibUnmarriedYB"             => $row["sib_unmarried_yb"],
        "sibUnmarriedES"             => $row["sib_unmarried_es"],
        "sibUnmarriedYS"             => $row["sib_unmarried_ys"],

        "others"                     => $row["others"],
        "height"                     => $row["height"],
        "weight"                     => $row["weight"],
        "bloodGroup"                 => $row["blood_group"],
        "diet"                       => $row["diet"],
        "disability"                 => $row["disability"],
        "complexion"                 => $row["complexion"],

        "qualification"              => $row["qualification"],
        "job"                        => $row["job"],
        "placeJob"                   => $row["place_job"],
        "incomeMonth"                => $row["income_month"],

        "partnerQualification"       => $row["partner_qualification"],
        "partnerJob"                 => $row["partner_job"],
        "partnerJobRequirement"      => $row["partner_job_requirement"],
        "partnerIncomeMonth"         => $row["partner_income_month"],
        "partnerAgeFrom"             => $row["partner_age_from"],
        "partnerAgeTo"               => $row["partner_age_to"],
        "partnerDiet"                => $row["partner_diet"],
        "partnerHoroscopeRequired"   => $row["partner_horoscope_required"],
        "partnerMaritalStatus"       => $row["partner_marital_status"],
        "partnerCaste"               => $row["partner_caste"],
        "partnerSubCaste"            => $row["partner_sub_caste"],
        "partnerOtherRequirement"    => $row["partner_other_requirement"],

        "caste"                      => $row["caste"],
        "subCaste"                   => $row["sub_caste"],
        "gothram"                    => $row["gothram"],
        "star"                       => $row["star"],
        "raasi"                      => $row["raasi"],
        "padam"                      => $row["padam"],
        "laknam"                     => $row["laknam"],

        "permanentAddress"           => $row["permanent_address"],
        "presentAddress"             => $row["present_address"],
        "contactPerson"              => $row["contact_person"],
        "contactNumber"              => $row["contact_number"],

        "photoPreviews"              => $photoPreviews,
        "horoscopePreview"           => [
            "rasi"  => $row["rasi_photo"]  ?? null,
            "amsam" => $row["amsam_photo"] ?? null,
        ],

        "createdAt"                  => $row["created_at"] ?? null,
    ];
}

try {
    // ──────── Single profile by id ────────
    if (isset($_GET["id"])) {
        $id = filter_var($_GET["id"], FILTER_VALIDATE_INT);
        if (!$id) {
            http_response_code(400);
            echo json_encode(["success" => false, "message" => "Invalid id"]);
            exit;
        }

        $stmt = $pdo->prepare("SELECT * FROM registrations WHERE id = :id LIMIT 1");
        $stmt->execute([":id" => $id]);
        $row = $stmt->fetch();

        if (!$row) {
            http_response_code(404);
            echo json_encode(["success" => false, "message" => "Profile not found"]);
            exit;
        }

        echo json_encode(["success" => true, "profile" => shapeProfile($row)]);
        exit;
    }

    // ──────── List with filters ────────
    $where  = [];
    $params = [];

    // gender (Male / Female)
    if (!empty($_GET["gender"]) && in_array($_GET["gender"], ["Male", "Female"], true)) {
        $where[] = "gender = :gender";
        $params[":gender"] = $_GET["gender"];
    }

    // caste, sub-caste, mother tongue (exact match)
    foreach (["caste" => "caste", "subCaste" => "sub_caste", "motherTongue" => "mother_tongue"] as $param => $col) {
        if (!empty($_GET[$param])) {
            $where[] = "$col = :$col";
            $params[":$col"] = $_GET[$param];
        }
    }

    // free-text search on name / nativity / job
    if (!empty($_GET["q"])) {
        $where[] = "(name LIKE :q OR nativity LIKE :q OR job LIKE :q)";
        $params[":q"] = "%" . $_GET["q"] . "%";
    }

    // age range — derived from dob
    if (!empty($_GET["minAge"]) && ctype_digit((string) $_GET["minAge"])) {
        $where[] = "TIMESTAMPDIFF(YEAR, dob, CURDATE()) >= :minAge";
        $params[":minAge"] = (int) $_GET["minAge"];
    }
    if (!empty($_GET["maxAge"]) && ctype_digit((string) $_GET["maxAge"])) {
        $where[] = "TIMESTAMPDIFF(YEAR, dob, CURDATE()) <= :maxAge";
        $params[":maxAge"] = (int) $_GET["maxAge"];
    }

    // pagination — clamp to sane bounds
    $limit  = isset($_GET["limit"])  ? max(1, min(100, (int) $_GET["limit"]))  : 24;
    $offset = isset($_GET["offset"]) ? max(0, (int) $_GET["offset"])           : 0;

    $whereSql = $where ? "WHERE " . implode(" AND ", $where) : "";

    // total count for pagination UI
    $countStmt = $pdo->prepare("SELECT COUNT(*) AS c FROM registrations $whereSql");
    $countStmt->execute($params);
    $total = (int) $countStmt->fetch()["c"];

    // limit/offset are bound as ints — can't use named params with PDO emulation off,
    // so concatenate the already-validated integers
    $sql = "SELECT * FROM registrations $whereSql ORDER BY id DESC LIMIT $limit OFFSET $offset";
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $rows = $stmt->fetchAll();

    $profiles = array_map("shapeProfile", $rows);

    echo json_encode([
        "success"  => true,
        "total"    => $total,
        "limit"    => $limit,
        "offset"   => $offset,
        "profiles" => $profiles,
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Database error: " . $e->getMessage()]);
}
