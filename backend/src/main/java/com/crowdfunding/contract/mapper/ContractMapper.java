package com.crowdfunding.contract.mapper;

import java.math.BigDecimal;
import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Options;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;
import org.apache.ibatis.mapping.StatementType;

import com.crowdfunding.contract.dto.ContractDetailRow;
import com.crowdfunding.contract.dto.ContractListRow;
import com.crowdfunding.contract.dto.ContractSummaryRow;
import com.crowdfunding.contract.dto.ProjectForSignRow;

@Mapper
public interface ContractMapper {

    @Select("SELECT SEQ_CONTRACT.NEXTVAL FROM DUAL")
    Long nextContractId();

    ProjectForSignRow selectProjectForSign(@Param("projectId") Long projectId);

    @Options(statementType = StatementType.CALLABLE)
    @Update("{CALL pkg_contract.sign_contract("
            + "#{projectId,jdbcType=NUMERIC}, #{userId,jdbcType=NUMERIC}, "
            + "#{contractId,jdbcType=NUMERIC}, #{contractNo,jdbcType=VARCHAR}, "
            + "#{supportAmount,jdbcType=NUMERIC}, #{amountUpper,jdbcType=VARCHAR})}")
    void signContract(@Param("projectId") Long projectId,
                      @Param("userId") Long userId,
                      @Param("contractId") Long contractId,
                      @Param("contractNo") String contractNo,
                      @Param("supportAmount") BigDecimal supportAmount,
                      @Param("amountUpper") String amountUpper);

    ContractSummaryRow selectSummary(@Param("userId") Long userId);

    List<ContractListRow> selectContracts(@Param("userId") Long userId,
                                          @Param("offset") int offset,
                                          @Param("pageSize") int pageSize);

    ContractDetailRow selectContractDetail(@Param("contractId") Long contractId);
}
